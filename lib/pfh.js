// Browser client for the PFH Supabase project (Auth, REST and Storage over plain fetch).
// Public browser credentials only. Never place a service-role key here.
export const PFH_CONFIG = Object.freeze({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://bexdxlsoqyqosdzapwwi.supabase.co',
  key: process.env.NEXT_PUBLIC_SUPABASE_KEY || 'sb_publishable_eZBJDM7ouwfS3Ef1GrrPHQ_0MeL2gJd',
});

export const WHATSAPP_URL = 'https://chat.whatsapp.com/IGHesW0bVHKGP6z6iSSWLD?mode=gi_t';
export const INSTAGRAM_URL = 'https://www.instagram.com/petrol.fukna.hai/';

const SESSION_KEY = 'pfh.auth.v1';

// Globals are read at call time so the same code runs in the browser and in Node tests.
export function createPFH() {
  let memorySession = null;
  let refreshPromise = null;

  function session() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null') || memorySession; }
    catch { return memorySession; }
  }

  function saveSession(value) {
    memorySession = value && value.access_token
      ? { ...value, expires_at: value.expires_at || Math.floor(Date.now() / 1000) + (value.expires_in || 3600) }
      : null;
    try {
      if (memorySession) localStorage.setItem(SESSION_KEY, JSON.stringify(memorySession));
      else localStorage.removeItem(SESSION_KEY);
    } catch { /* Current tab can still use the session when storage is unavailable. */ }
    return memorySession;
  }

  async function request(path, { method = 'GET', body, token, headers = {} } = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const isBlob = typeof Blob !== 'undefined' && body instanceof Blob;
      const response = await fetch(PFH_CONFIG.url + path, {
        method,
        signal: controller.signal,
        headers: {
          apikey: PFH_CONFIG.key,
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body !== undefined && !isBlob ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
        ...(body !== undefined ? { body: isBlob ? body : JSON.stringify(body) } : {}),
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
    } finally {
      clearTimeout(timeout);
    }
  }

  async function accessToken() {
    const saved = session();
    if (!saved?.access_token) return null;
    if (saved.expires_at > Date.now() / 1000 + 60) return saved.access_token;
    if (!saved.refresh_token) { saveSession(null); return null; }
    if (!refreshPromise) {
      refreshPromise = request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: saved.refresh_token } })
        .then(saveSession)
        .catch(error => { if (error.status === 400 || error.status === 401) saveSession(null); throw error; })
        .finally(() => { refreshPromise = null; });
    }
    return (await refreshPromise)?.access_token;
  }

  async function user() {
    const token = await accessToken();
    if (!token) return null;
    try { return await request('/auth/v1/user', { token }); }
    catch (error) {
      if (error.status === 401 || error.status === 403) { saveSession(null); return null; }
      throw error;
    }
  }

  async function login(email, password) {
    const data = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
    if (!data?.access_token || !data?.user) throw new Error('The server did not return a login session. Please try again.');
    saveSession(data);
    return data;
  }

  async function signup(email, password, metadata) {
    const redirect = location.origin + '/profile/';
    const result = await request('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirect), { method: 'POST', body: { email, password, data: metadata } });
    if (result?.access_token) saveSession(result);
    return result;
  }

  async function recover(email) {
    return request('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + '/reset/'), { method: 'POST', body: { email } });
  }

  async function logout() {
    try {
      const token = await accessToken();
      if (token) await request('/auth/v1/logout', { method: 'POST', token });
    } finally {
      saveSession(null);
    }
  }

  async function updateMetadata(data) {
    const token = await accessToken();
    if (!token) throw new Error('Your session has expired. Please log in again.');
    return request('/auth/v1/user', { method: 'PUT', token, body: { data } });
  }

  // Reads Supabase's email-link callback (#access_token=…) and keeps the session once verified.
  async function consumeCallback() {
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get('error_description')) {
      const detail = hash.get('error_description');
      history.replaceState(null, '', location.pathname + location.search);
      throw new Error(detail);
    }
    if (!hash.get('access_token')) return null;
    const candidate = {
      access_token: hash.get('access_token'),
      refresh_token: hash.get('refresh_token'),
      expires_in: Number(hash.get('expires_in')) || 3600,
      expires_at: Number(hash.get('expires_at')) || undefined,
    };
    const type = hash.get('type');
    history.replaceState(null, '', location.pathname + location.search);
    // Verify the callback against Auth before keeping the session.
    const verifiedUser = await request('/auth/v1/user', { token: candidate.access_token });
    saveSession({ ...candidate, user: verifiedUser });
    return type;
  }

  return Object.freeze({ request, session, saveSession, accessToken, user, login, signup, recover, logout, updateMetadata, consumeCallback });
}

// One shared client per browser tab.
export const PFH = createPFH();
