'use strict';
// Public browser credentials from the original PFH project. Never place a service-role key here.
const PFH_CONFIG = Object.freeze({ url: 'https://bexdxlsoqyqosdzapwwi.supabase.co', key: 'sb_publishable_eZBJDM7ouwfS3Ef1GrrPHQ_0MeL2gJd' });
window.PFH = (() => {
  const sessionKey = 'pfh.auth.v1';
  let memorySession = null;
  let refreshPromise = null;
  function session() {
    try { return JSON.parse(localStorage.getItem(sessionKey) || 'null') || memorySession; }
    catch { return memorySession; }
  }
  function saveSession(value) {
    memorySession = value && value.access_token ? { ...value, expires_at: value.expires_at || Math.floor(Date.now() / 1000) + (value.expires_in || 3600) } : null;
    try { if (memorySession) localStorage.setItem(sessionKey, JSON.stringify(memorySession)); else localStorage.removeItem(sessionKey); } catch { /* Current tab can still use the session when storage is unavailable. */ }
    return memorySession;
  }
  async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(PFH_CONFIG.url + path, {
        method, signal: controller.signal,
        headers: { apikey: PFH_CONFIG.key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body !== undefined && !(body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}), ...headers },
        ...(body !== undefined ? { body: body instanceof Blob ? body : JSON.stringify(body) } : {})
      });
      const text = await response.text();
      let data;
      try { data = text ? JSON.parse(text) : null; } catch { data = null; }
      if (!response.ok) {
        const error = new Error(data?.msg || data?.message || data?.error_description || data?.error || 'The server could not complete this request. Please try again.');
        error.status = response.status;
        error.code = data?.code || data?.error_code;
        throw error;
      }
      return data;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('The connection timed out. Please check your internet and try again.');
      if (error instanceof TypeError) throw new Error('Could not connect to PFH. Check your internet connection and try again. If this continues, the PFH account service may be unavailable.');
      throw error;
    } finally { clearTimeout(timeout); }
  }
  async function accessToken() {
    const saved = session();
    if (!saved?.access_token) return null;
    if (saved.expires_at > Date.now() / 1000 + 60) return saved.access_token;
    if (!saved.refresh_token) { saveSession(null); return null; }
    if (!refreshPromise) refreshPromise = request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: saved.refresh_token } })
      .then(saveSession).catch(error => { if (error.status === 400 || error.status === 401) saveSession(null); throw error; }).finally(() => { refreshPromise = null; });
    return (await refreshPromise)?.access_token;
  }
  async function user() {
    const token = await accessToken();
    if (!token) return null;
    try { return await request('/auth/v1/user', { token }); }
    catch (error) { if (error.status === 401 || error.status === 403) { saveSession(null); return null; } throw error; }
  }
  async function login(email, password) {
    const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
    if (!data?.access_token || !data?.user) throw new Error('The server did not return a login session. Please try again.');
    saveSession(data);
    return data;
  }
  async function signup(email, password, metadata) {
    const redirect = location.origin + '/profile.html';
    const result = await request('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirect), { method: 'POST', body: { email, password, data: metadata } });
    if (result?.access_token) saveSession(result);
    return result;
  }
  async function logout() {
    try { const token = await accessToken(); if (token) await request('/auth/v1/logout', { method: 'POST', token }); }
    finally { saveSession(null); }
  }
  async function updateMetadata(data) {
    const token = await accessToken();
    if (!token) throw new Error('Your session has expired. Please log in again.');
    return request('/auth/v1/user', { method: 'PUT', token, body: { data } });
  }
  async function consumeCallback() {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get('error_description')) {
      const detail = hash.get('error_description');
      history.replaceState(null, '', location.pathname + location.search);
      throw new Error(detail);
    }
    if (!hash.get('access_token')) return null;
    const candidate = { access_token: hash.get('access_token'), refresh_token: hash.get('refresh_token'), expires_in: Number(hash.get('expires_in')) || 3600, expires_at: Number(hash.get('expires_at')) || undefined };
    const type = hash.get('type');
    history.replaceState(null, '', location.pathname + location.search);
    // Verify the callback against Auth before keeping the session.
    const verifiedUser = await request('/auth/v1/user', { token: candidate.access_token });
    saveSession({ ...candidate, user: verifiedUser });
    return type;
  }
  function message(node, text, type = '') { if (node) { node.textContent = text; node.className = 'form-message' + (type ? ' ' + type : ''); } }
  return Object.freeze({ request, session, saveSession, accessToken, user, login, signup, logout, updateMetadata, consumeCallback, message });
})();

document.addEventListener('DOMContentLoaded', () => {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav?.classList.toggle('open', open);
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { nav.classList.remove('open'); menu?.setAttribute('aria-expanded', 'false'); menu?.setAttribute('aria-label', 'Open navigation'); }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav?.classList.contains('open')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open navigation'); menu.focus(); } });
  if ('IntersectionObserver' in window && nav) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { nav.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.hash === '#' + entry.target.id)); } }), { rootMargin: '-20% 0px -50% 0px' });
    document.querySelectorAll('main>section[id]').forEach(section => observer.observe(section));
  }
  document.querySelectorAll('[data-year]').forEach(node => { node.textContent = new Date().getFullYear(); });
  if (PFH.session()?.access_token) document.querySelectorAll('[data-account]').forEach(a => { a.href = 'profile.html'; a.childNodes[0].textContent = 'My profile '; });
  const captionForm = document.getElementById('captionForm');
  captionForm?.addEventListener('submit', event => {
    event.preventDefault();
    const values = new FormData(captionForm);
    const bike = String(values.get('bike')).trim(), ride = String(values.get('event')).trim(), place = String(values.get('location')).trim();
    if (!bike || !ride || !place) { PFH.message(document.getElementById('captionMessage'), 'Fill in your bike, ride and location first.', 'error'); return; }
    document.getElementById('captionOutput').value = `🏍️ ${ride}\n\nBike: ${bike}\n📍 ${place}\n\nGood bikes, good people and great rides.\nRide together. Explore together. Stay safe.\n\nDM @petrol.fukna.hai to connect with the community!\n\n#PFH #PetrolFuknaHai #BikeCommunity #BikersOfIndia #BikeRide #MotorcycleLife #RideTogether #BikeMeetup #IndianBikers #MotorcycleCommunity`;
    document.querySelector('.caption-output').hidden = false;
    document.getElementById('copyCaption').hidden = false;
    PFH.message(document.getElementById('captionMessage'), 'Your caption is ready. Edit your details above to generate another.', 'success');
  });
  document.getElementById('copyCaption')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(document.getElementById('captionOutput').value); PFH.message(document.getElementById('captionMessage'), 'Caption and hashtags copied!', 'success'); }
    catch { document.getElementById('captionOutput').select(); PFH.message(document.getElementById('captionMessage'), 'Select and copy the caption above. Clipboard access is unavailable in this browser.'); }
  });
  if (document.getElementById('ridesContainer')) loadRides();
});

async function loadRides() {
  try {
    const rides = await PFH.request('/rest/v1/rides?select=*&limit=30');
    if (!Array.isArray(rides)) return;
    const upcoming = rides.filter(ride => {
      const date = ride.date || ride.start_date || ride.ride_date;
      const status = String(ride.status || '').toLowerCase();
      return !['cancelled', 'canceled', 'completed', 'draft'].includes(status) && (!date || new Date(date).getTime() >= new Date().setHours(0, 0, 0, 0));
    }).sort((a,b) => new Date(a.date || a.start_date || a.ride_date || 0) - new Date(b.date || b.start_date || b.ride_date || 0));
    document.getElementById('rideCount').textContent = upcoming.length;
    if (!upcoming.length) return;
    const container = document.getElementById('ridesContainer');
    container.replaceChildren();
    const list = document.createElement('div'); list.className = 'ride-list';
    for (const ride of upcoming) {
      const card = document.createElement('article'); card.className = 'ride-card';
      const date = ride.date || ride.start_date || ride.ride_date;
      const tag = document.createElement('span'); tag.className = 'outline-label';
      tag.textContent = date ? new Date(date).toLocaleDateString('en-IN', { day:'numeric',month:'short',year:'numeric' }) : 'DATE TO BE ANNOUNCED';
      const title = document.createElement('h3'); title.textContent = ride.title || ride.name || 'PFH COMMUNITY RIDE';
      const place = document.createElement('p'); place.textContent = ride.location || ride.meeting_point || 'Meetup details coming soon';
      const description = document.createElement('p'); description.textContent = ride.description || 'Connect with the PFH community for details.';
      const link = document.createElement('a'); link.className = 'button red';
      let registration;
      try { const candidate = new URL(ride.registration_url); if (['https:','http:'].includes(candidate.protocol)) registration = candidate.href; } catch { /* Use the official community link when no valid registration URL is provided. */ }
      link.href = registration || 'https://chat.whatsapp.com/IGHesW0bVHKGP6z6iSSWLD?mode=gi_t';
      link.textContent = registration ? 'REGISTER FOR THIS RIDE' : 'GET RIDE DETAILS'; link.target = '_blank'; link.rel = 'noopener noreferrer';
      card.append(tag,title,place,description,link); list.append(card);
    }
    container.append(list);
  } catch {
    document.getElementById('rideCount').textContent = '—';
    document.getElementById('ridesStatus').textContent = 'Live ride details aren’t available right now. Join the PFH community for the latest announcements, routes and meetup points.';
  }
}
