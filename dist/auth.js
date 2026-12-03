'use strict';
document.addEventListener('DOMContentLoaded', async () => {
  const authMessage = document.getElementById('authMessage');
  const say = (text, type) => PFH.message(authMessage, text, type);
  document.querySelectorAll('[data-toggle-password]').forEach(button => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.togglePassword);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password'; button.textContent = show ? 'Hide' : 'Show';
    button.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); button.setAttribute('aria-pressed', String(show));
  }));
  const dob = document.querySelector('input[name=date_of_birth]:not([readonly])');
  if (dob) { const today = new Date(); dob.max = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`; }
  let callbackType;
  try { callbackType = await PFH.consumeCallback(); }
  catch (error) { PFH.message(authMessage || document.getElementById('profileMessage'), error.message, 'error'); }
  if (callbackType === 'recovery' && !document.getElementById('resetForm')) { location.replace('reset.html?recovery=1'); return; }

  async function submit(form, pending, action) {
    const button = form.querySelector('button[type=submit]');
    if (button.disabled) return;
    const original = button.innerHTML; button.disabled = true; button.textContent = pending;
    say(pending);
    try { await action(new FormData(form)); }
    catch (error) { say(error.message || 'Something went wrong. Please try again.', 'error'); }
    finally { button.disabled = false; button.innerHTML = original; }
  }
  const loginForm = document.getElementById('loginForm');
  loginForm?.addEventListener('submit', event => {
    event.preventDefault();
    submit(loginForm, 'LOGGING IN…', async values => {
      await PFH.login(String(values.get('email')).trim(), String(values.get('password')));
      say('You’re logged in. Opening your rider profile…', 'success'); location.assign('profile.html');
    });
  });
  const signupForm = document.getElementById('signupForm');
  signupForm?.addEventListener('submit', event => {
    event.preventDefault();
    submit(signupForm, 'CREATING YOUR ACCOUNT…', async values => {
      const metadata = Object.fromEntries(['full_name','date_of_birth','username','bike_name','city'].map(key => [key,String(values.get(key)).trim()]));
      metadata.bike_cc = Number(values.get('bike_cc'));
      if (Object.values(metadata).some(value => value === '') || !Number.isInteger(metadata.bike_cc) || metadata.bike_cc < 1 || metadata.bike_cc > 10000) throw new Error('Please complete your rider details and enter a valid engine capacity.');
      if (metadata.date_of_birth > dob.max) throw new Error('Please enter a date of birth in the past.');
      const result = await PFH.signup(String(values.get('email')).trim(), String(values.get('password')), metadata);
      if (result?.access_token) { say('Welcome to PFH! Opening your profile…', 'success'); location.assign('profile.html'); }
      else { say('Check your email for the next step. If this address already has an account, log in or reset your password.', 'success'); signupForm.querySelector('[name=password]').value = ''; }
    });
  });
  const resetForm = document.getElementById('resetForm');
  if (resetForm) {
    const recovery = callbackType === 'recovery' || new URLSearchParams(location.search).get('recovery') === '1';
    if (recovery && !PFH.session()) say('This reset session has expired. Please request a new link.', 'error');
    if (recovery && PFH.session()) {
      document.getElementById('resetTitle').textContent = 'A FRESH START.';
      document.getElementById('resetDescription').textContent = 'Choose a new password for your PFH account.';
      document.getElementById('resetEmailLabel').hidden = true; resetForm.elements.email.disabled = true;
      document.getElementById('resetPasswordField').hidden = false; resetForm.elements.password.disabled = false;
      document.getElementById('resetSubmit').textContent = 'UPDATE PASSWORD';
    }
    resetForm.addEventListener('submit', event => {
      event.preventDefault();
      submit(resetForm, 'PLEASE WAIT…', async values => {
        if (recovery && PFH.session()) {
          const token = await PFH.accessToken();
          await PFH.request('/auth/v1/user', { method:'PUT', token, body:{ password:String(values.get('password')) } });
          say('Password updated. Your account is ready.', 'success'); location.assign('profile.html');
        } else {
          await PFH.request('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + '/reset.html'), { method:'POST', body:{ email:String(values.get('email')).trim() } });
          say('If this email has a PFH account, a reset link will arrive shortly. Please check your inbox and spam folder.', 'success');
        }
      });
    });
  }
  if (document.getElementById('profileForm')) await initProfile();
});

async function initProfile() {
  const message = document.getElementById('profileMessage');
  const saveMessage = document.getElementById('saveMessage');
  const form = document.getElementById('profileForm');
  const picture = document.getElementById('profilePicture');
  const avatar = document.getElementById('avatarInput');
  const logout = document.getElementById('logoutButton');
  let currentUser, profile, databaseProfile = false, selectedAvatar = null, previewUrl = null;
  const safeImage = value => { try { const url = new URL(value); return url.protocol === 'https:' ? url.href : 'assets/avatar.svg'; } catch { return 'assets/avatar.svg'; } };
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try { await PFH.logout(); } catch { /* A local logout still completes if the service is unavailable. */ }
    location.assign('login.html');
  });
  try {
    currentUser = await PFH.user();
    if (!currentUser) { location.replace('login.html'); return; }
    const metadata = currentUser.user_metadata || {};
    profile = { ...metadata };
    try {
      const token = await PFH.accessToken();
      const rows = await PFH.request('/rest/v1/profiles?id=eq.' + encodeURIComponent(currentUser.id) + '&select=*', { token });
      if (Array.isArray(rows) && rows[0]) { profile = { ...metadata, ...rows[0] }; databaseProfile = true; }
    } catch { /* Auth metadata is a valid source for the rider's own details if the optional profiles table is unavailable. */ }
    for (const key of ['full_name','username','city','bike_name','date_of_birth']) form.elements[key].value = profile[key] || '';
    form.elements.email.value = currentUser.email || '';
    form.elements.bike_cc.value = profile.bike_cc ? `${profile.bike_cc} CC` : '';
    form.elements.bio.value = profile.bio || '';
    document.getElementById('displayName').textContent = profile.full_name || 'PFH RIDER';
    document.getElementById('displayUsername').textContent = profile.username ? '@' + profile.username : '@rider';
    picture.src = safeImage(profile.avatar_url);
    picture.onerror = () => { picture.onerror = null; picture.src = 'assets/avatar.svg'; };
    const counter = () => { document.getElementById('bioCounter').textContent = form.elements.bio.value.length + ' / 500 characters'; };
    counter(); form.elements.bio.addEventListener('input',counter);
    document.getElementById('profileCard').hidden = false;
    PFH.message(message, 'Welcome back. Make yourself at home.', 'success');
  } catch (error) { PFH.message(message, error.message + ' Refresh this page to try again.', 'error'); return; }
  avatar.addEventListener('change', () => {
    const file = avatar.files[0];
    selectedAvatar = null;
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
    picture.src = safeImage(profile.avatar_url);
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 5*1024*1024) {
      avatar.value = ''; PFH.message(saveMessage, 'Choose a JPG, PNG or WebP image smaller than 5 MB.', 'error'); return;
    }
    selectedAvatar = file; previewUrl = URL.createObjectURL(file); picture.src = previewUrl;
    PFH.message(saveMessage, 'Photo preview ready. Save changes to upload it.');
  });
  window.addEventListener('pagehide', () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, { once:true });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type=submit]'); if (button.disabled) return;
    button.disabled = true; avatar.disabled = true; PFH.message(saveMessage, 'Saving your rider profile…');
    let uploadedPath = null;
    try {
      const token = await PFH.accessToken(); if (!token) throw new Error('Your session has expired. Please log in again.');
      let avatarUrl = profile.avatar_url || '';
      if (selectedAvatar) {
        const extension = { 'image/png':'png', 'image/jpeg':'jpg', 'image/webp':'webp' }[selectedAvatar.type];
        uploadedPath = currentUser.id + '/avatar-' + crypto.randomUUID() + '.' + extension;
        await PFH.request('/storage/v1/object/rider-avatars/' + uploadedPath, { method:'POST', token, body:selectedAvatar, headers:{ 'Content-Type':selectedAvatar.type, 'x-upsert':'false' } });
        avatarUrl = PFH_CONFIG.url + '/storage/v1/object/public/rider-avatars/' + uploadedPath;
      }
      const updates = { bio:form.elements.bio.value.trim(), avatar_url:avatarUrl };
      if (databaseProfile) {
        const saved = await PFH.request('/rest/v1/profiles?id=eq.' + encodeURIComponent(currentUser.id), { method:'PATCH', token, body:updates, headers:{ Prefer:'return=representation' } });
        if (!Array.isArray(saved) || saved.length !== 1) throw new Error('Your profile could not be updated. Please try again or contact PFH.');
      } else {
        await PFH.updateMetadata({ ...(currentUser.user_metadata || {}), ...updates });
        currentUser.user_metadata = { ...(currentUser.user_metadata || {}), ...updates };
      }
      Object.assign(profile, updates); selectedAvatar = null; avatar.value = '';
      if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
      picture.src = safeImage(avatarUrl);
      PFH.message(saveMessage, 'Your rider profile has been saved!', 'success');
    } catch (error) {
      PFH.message(saveMessage, 'Could not save your profile: ' + error.message, 'error');
      // If an upload succeeded but saving failed, the object is retained for retry/administrator cleanup.
    } finally { button.disabled = false; avatar.disabled = false; }
  });
}
