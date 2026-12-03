'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FormMessage from './FormMessage';
import { PFH, PFH_CONFIG } from '@/lib/pfh';
import { useAuthCallback } from '@/lib/useAuthCallback';

function formatDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return value || '';
  const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

const DEFAULT_AVATAR = '/assets/avatar.svg';
const AVATAR_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

function safeImage(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : DEFAULT_AVATAR;
  } catch {
    return DEFAULT_AVATAR;
  }
}

export default function ProfileView() {
  const router = useRouter();
  const callback = useAuthCallback();
  const [message, setMessage] = useState({ text: 'Loading your rider profile…' });
  const [saveMessage, setSaveMessage] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [databaseProfile, setDatabaseProfile] = useState(false);
  const [bio, setBio] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const avatarInput = useRef(null);

  // Load the signed-in rider once any email-link callback has been handled.
  useEffect(() => {
    if (!callback.ready) return;
    if (callback.error) setMessage({ text: callback.error, type: 'error' });
    let active = true;
    (async () => {
      try {
        const user = await PFH.user();
        if (!active) return;
        if (!user) { router.replace('/login/'); return; }
        const metadata = user.user_metadata || {};
        let loaded = { ...metadata };
        let fromDatabase = false;
        try {
          const token = await PFH.accessToken();
          const rows = await PFH.request('/rest/v1/profiles?id=eq.' + encodeURIComponent(user.id) + '&select=*', { token });
          if (Array.isArray(rows) && rows[0]) { loaded = { ...metadata, ...rows[0] }; fromDatabase = true; }
        } catch { /* Auth metadata is a valid source for the rider's own details if the optional profiles table is unavailable. */ }
        if (!active) return;
        setCurrentUser(user);
        setProfile(loaded);
        setDatabaseProfile(fromDatabase);
        setBio(loaded.bio || '');
        setMessage({ text: 'Welcome back. Make yourself at home.', type: 'success' });
      } catch (error) {
        if (active) setMessage({ text: error.message + ' Refresh this page to try again.', type: 'error' });
      }
    })();
    return () => { active = false; };
  }, [callback, router]);

  // Release the preview object URL when it changes or the page unmounts.
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  async function onLogout() {
    setLoggingOut(true);
    try { await PFH.logout(); } catch { /* A local logout still completes if the service is unavailable. */ }
    router.push('/login/');
  }

  function onAvatarChange(event) {
    const file = event.target.files[0];
    setSelectedAvatar(null);
    setPreviewUrl(null);
    setAvatarFailed(false);
    if (!file) return;
    if (!AVATAR_TYPES[file.type] || file.size > 5 * 1024 * 1024) {
      event.target.value = '';
      setSaveMessage({ text: 'Choose a JPG, PNG or WebP image smaller than 5 MB.', type: 'error' });
      return;
    }
    setSelectedAvatar(file);
    setPreviewUrl(URL.createObjectURL(file));
    setSaveMessage({ text: 'Photo preview ready. Save changes to upload it.' });
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveMessage({ text: 'Saving your rider profile…' });
    try {
      const token = await PFH.accessToken();
      if (!token) throw new Error('Your session has expired. Please log in again.');
      let avatarUrl = profile.avatar_url || '';
      if (selectedAvatar) {
        const uploadedPath = currentUser.id + '/avatar-' + crypto.randomUUID() + '.' + AVATAR_TYPES[selectedAvatar.type];
        await PFH.request('/storage/v1/object/rider-avatars/' + uploadedPath, {
          method: 'POST', token, body: selectedAvatar, headers: { 'Content-Type': selectedAvatar.type, 'x-upsert': 'false' },
        });
        avatarUrl = PFH_CONFIG.url + '/storage/v1/object/public/rider-avatars/' + uploadedPath;
      }
      const updates = { bio: bio.trim(), avatar_url: avatarUrl };
      if (databaseProfile) {
        const saved = await PFH.request('/rest/v1/profiles?id=eq.' + encodeURIComponent(currentUser.id), {
          method: 'PATCH', token, body: updates, headers: { Prefer: 'return=representation' },
        });
        if (!Array.isArray(saved) || saved.length !== 1) throw new Error('Your profile could not be updated. Please try again or contact PFH.');
      } else {
        const merged = { ...(currentUser.user_metadata || {}), ...updates };
        await PFH.updateMetadata(merged);
        setCurrentUser(user => ({ ...user, user_metadata: merged }));
      }
      setProfile(value => ({ ...value, ...updates }));
      setSelectedAvatar(null);
      setPreviewUrl(null);
      setAvatarFailed(false);
      if (avatarInput.current) avatarInput.current.value = '';
      setSaveMessage({ text: 'Your rider profile has been saved!', type: 'success' });
    } catch (error) {
      // If an upload succeeded but saving failed, the object is retained for retry/administrator cleanup.
      setSaveMessage({ text: 'Could not save your profile: ' + error.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  const picture = previewUrl || (avatarFailed ? DEFAULT_AVATAR : safeImage(profile?.avatar_url));
  const field = key => profile?.[key] || '';

  return (
    <main className="profile-main">
      <div className="profile-heading">
        <div>
          <p className="eyebrow">YOUR PLACE IN THE PACK</p>
          <h1>RIDER PROFILE.</h1>
        </div>
        <button id="logoutButton" className="button outline" type="button" onClick={onLogout} disabled={loggingOut}>LOG OUT</button>
      </div>
      <FormMessage id="profileMessage" message={message} />
      <section className="profile-card" id="profileCard" hidden={!profile}>
        <div className="profile-identity">
          <div className="avatar-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied remote/blob URLs */}
            <img className="avatar" id="profilePicture" src={picture} alt="Your rider avatar" onError={() => setAvatarFailed(true)} />
            <label htmlFor="avatarInput" className="upload-control">CHANGE PHOTO</label>
            <input id="avatarInput" ref={avatarInput} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={onAvatarChange} disabled={saving} />
          </div>
          <div>
            <h2 id="displayName">{field('full_name') || 'PFH RIDER'}</h2>
            <p id="displayUsername">{profile?.username ? '@' + profile.username : '@rider'}</p>
          </div>
        </div>
        <form id="profileForm" onSubmit={onSubmit}>
          <div className="profile-form-grid">
            <label>Full name<input name="full_name" readOnly value={field('full_name')} /></label>
            <label>Username<input name="username" readOnly value={field('username')} /></label>
            <label>Email address<input name="email" type="email" readOnly value={currentUser?.email || ''} /></label>
            <label>City<input name="city" readOnly value={field('city')} /></label>
            <label>Bike name<input name="bike_name" readOnly value={field('bike_name')} /></label>
            <label>Engine capacity<input name="bike_cc" readOnly value={profile?.bike_cc ? `${profile.bike_cc} CC` : ''} /></label>
            <label>Date of birth<input name="date_of_birth" readOnly value={formatDate(profile?.date_of_birth)} /></label>
            <label className="wide">
              Rider bio
              <textarea name="bio" id="bio" rows={4} maxLength={500} placeholder="Your machine, your favourite roads, your riding story…" value={bio} onChange={event => setBio(event.target.value)} />
              <span className="bio-counter" id="bioCounter">{bio.length} / 500 characters</span>
            </label>
          </div>
          <div className="profile-actions">
            <button className="button red" type="submit" disabled={saving}>SAVE CHANGES <span className="button-icon">+</span></button>
            <Link className="text-link" href="/#events">Find your next ride</Link>
          </div>
          <FormMessage id="saveMessage" message={saveMessage} />
        </form>
      </section>
    </main>
  );
}
