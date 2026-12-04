'use client';
import { Plus, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FormMessage from './FormMessage';
import Calligraphy from './Calligraphy';
import { upcomingRides, rideDate, registrationUrl } from './Rides';
import { PFH, PFH_CONFIG, WHATSAPP_URL, INSTAGRAM_URL } from '@/lib/pfh';
import { useAuthCallback } from '@/lib/useAuthCallback';

function formatDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return value || '';
  const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

const DEFAULT_AVATAR = '/assets/avatar.svg';

// Dev-only: open /profile/?preview to see the dashboard with a sample rider, no login needed.
// NODE_ENV is fixed at build time, so this branch is removed from production builds.
const PREVIEW_USER = {
  id: '7c1f2a9e-4b3d-4e21-9a5f-0d2c8b7e6a11',
  email: 'rider@example.com',
  created_at: '2026-03-14T10:00:00Z',
  user_metadata: { full_name: 'Aaditya Naik', username: 'aadida7', city: 'Mumbai', bike_name: 'Vstorm', bike_cc: 248, date_of_birth: '2002-05-10', bio: '' },
};
const isPreview = () => process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('preview');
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
  const [nextRide, setNextRide] = useState(null);
  const [rideState, setRideState] = useState('loading');
  const [isAdmin, setIsAdmin] = useState(false);
  const avatarInput = useRef(null);

  // The rider's next ride, from the same public rides table as the home page.
  useEffect(() => {
    let active = true;
    PFH.request('/rest/v1/rides?select=*&limit=30')
      .then(data => { if (active) { setNextRide(Array.isArray(data) ? upcomingRides(data)[0] || null : null); setRideState('ready'); } })
      .catch(() => { if (active) setRideState('unavailable'); });
    return () => { active = false; };
  }, []);

  // Load the signed-in rider once any email-link callback has been handled.
  useEffect(() => {
    if (!callback.ready) return;
    if (isPreview()) {
      setCurrentUser(PREVIEW_USER);
      setProfile({ ...PREVIEW_USER.user_metadata });
      setIsAdmin(true);
      setMessage(null);
      return;
    }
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
        setMessage(null);
        PFH.accessToken()
          .then(token => PFH.request('/rest/v1/rpc/is_admin', { method: 'POST', token, body: {} }))
          .then(result => { if (active) setIsAdmin(result === true); })
          .catch(() => { /* No is_admin function yet, or not an admin: hide the admin link. */ });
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
    if (isPreview()) {
      setProfile(value => ({ ...value, bio: bio.trim(), ...(previewUrl ? { avatar_url: '' } : {}) }));
      setSaveMessage({ text: 'Preview mode: nothing was saved.', type: 'success' });
      return;
    }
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
  const firstName = (field('full_name').trim().split(/\s+/)[0] || 'rider').toUpperCase();
  const memberSince = currentUser?.created_at
    ? new Date(currentUser.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '';
  const riderNumber = currentUser?.id ? 'PFH-' + currentUser.id.replace(/-/g, '').slice(0, 6).toUpperCase() : '';
  const nextRideDate = nextRide && rideDate(nextRide);
  const nextRideLink = nextRide && registrationUrl(nextRide.registration_url);

  if (!profile) {
    return (
      <main className="dash dash-loading">
        <FormMessage id="profileMessage" message={message} />
      </main>
    );
  }

  return (
    <main className="dash">
      <section className="dash-hero">
        <div className="dash-hero-copy">
          <p className="eyebrow"><span className="tiny-line"></span> RIDER DASHBOARD</p>
          <h1>WELCOME BACK,<br /><span>{firstName}.</span></h1>
          <p className="dash-meta">
            <span>@{field('username') || 'rider'}</span>
            {field('city') && <span>{field('city')}</span>}
            {memberSince && <span>Riding with PFH since {memberSince}</span>}
          </p>
        </div>
        <button id="logoutButton" className="button outline dash-logout" type="button" onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? 'LOGGING OUT…' : 'LOG OUT'}
        </button>
      </section>

      {message?.type === 'error' && <FormMessage id="profileMessage" message={message} />}

      <div className="dash-grid">
        <article className="rider-pass" aria-label="Your PFH rider pass">
          <Calligraphy className="pass-watermark" />
          <header className="pass-top">
            <span>PFH RIDER PASS</span>
            <span>{riderNumber}</span>
          </header>
          <div className="pass-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- user-supplied remote/blob URLs */}
            <img className="avatar" id="profilePicture" src={picture} alt="Your rider avatar" onError={() => setAvatarFailed(true)} />
            <label htmlFor="avatarInput" className="upload-control">{previewUrl ? 'CHOOSE ANOTHER' : 'CHANGE PHOTO'}</label>
            <input id="avatarInput" ref={avatarInput} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={onAvatarChange} disabled={saving} />
            {selectedAvatar && (
              <button className="button red pass-save" type="submit" form="profileForm" disabled={saving}>
                {saving ? 'SAVING…' : 'SAVE PHOTO'}
              </button>
            )}
          </div>
          <h2 id="displayName">{field('full_name') || 'PFH RIDER'}</h2>
          <p className="pass-handle" id="displayUsername">@{field('username') || 'rider'}</p>
          <dl className="pass-details">
            <div><dt>Machine</dt><dd>{field('bike_name') || '—'}</dd></div>
            <div><dt>Engine</dt><dd>{profile.bike_cc ? `${profile.bike_cc} CC` : '—'}</dd></div>
            <div><dt>Home city</dt><dd>{field('city') || '—'}</dd></div>
            <div><dt>Member since</dt><dd>{memberSince || '—'}</dd></div>
          </dl>
          <footer className="pass-foot">RIDE SAFE. RIDE TOGETHER.</footer>
        </article>

        <div className="dash-side">
          <article className="dash-tile garage-tile">
            <p className="eyebrow">YOUR MACHINE</p>
            <h3>{field('bike_name') || 'Add your bike'}</h3>
            <p className="garage-cc">{profile.bike_cc || '—'}<span>CC</span></p>
          </article>

          <article className="dash-tile ride-tile" aria-live="polite">
            <p className="eyebrow">NEXT RIDE</p>
            {rideState === 'loading' && <p className="tile-note">Checking the ride calendar…</p>}
            {rideState !== 'loading' && nextRide && (
              <>
                <span className="outline-label">
                  {nextRideDate ? new Date(nextRideDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : 'DATE TO BE ANNOUNCED'}
                </span>
                <h3>{nextRide.title || 'PFH ride'}</h3>
                {nextRide.location && <p className="tile-note">{nextRide.location}</p>}
                <a className="text-link" href={nextRideLink || WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  {nextRideLink ? 'Register for this ride' : 'Join on WhatsApp'}
                </a>
              </>
            )}
            {rideState !== 'loading' && !nextRide && (
              <>
                <h3>Nothing on the calendar yet.</h3>
                <p className="tile-note">New rides get announced in the WhatsApp group first.</p>
                <a className="text-link" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Join the WhatsApp group</a>
              </>
            )}
          </article>

          <nav className="dash-links" aria-label="Rider shortcuts">
            {isAdmin && <Link className="dash-admin-link" href="/admin/">Admin: manage rides <ArrowRight aria-hidden="true" /></Link>}
            <Link href="/#events">All rides <ArrowRight aria-hidden="true" /></Link>
            <Link href="/crew/">Meet the crew <ArrowRight aria-hidden="true" /></Link>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">WhatsApp group <ArrowUpRight aria-hidden="true" /></a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram <ArrowUpRight aria-hidden="true" /></a>
          </nav>
        </div>
      </div>

      <section className="dash-edit">
        <div className="dash-edit-intro">
          <p className="eyebrow"><span className="tiny-line"></span> EDIT PROFILE</p>
          <h2>YOUR<br /><span>STORY.</span></h2>
          <p>Tell the pack about your machine, your favourite roads and how you got into riding.</p>
        </div>
        <form id="profileForm" onSubmit={onSubmit}>
          <label>
            Rider bio
            <textarea name="bio" id="bio" rows={5} maxLength={500} placeholder="Your machine, your favourite roads, your riding story…" value={bio} onChange={event => setBio(event.target.value)} />
            <span className="bio-counter" id="bioCounter">{bio.length} / 500</span>
          </label>
          <div className="profile-actions">
            <button className="button red" type="submit" disabled={saving}>{saving ? 'SAVING…' : <>SAVE CHANGES <Plus className="button-icon" aria-hidden="true" /></>}</button>
          </div>
          <FormMessage id="saveMessage" message={saveMessage} />
          <dl className="account-details">
            <div><dt>Email</dt><dd>{currentUser?.email}</dd></div>
            <div><dt>Date of birth</dt><dd>{formatDate(profile.date_of_birth) || '—'}</dd></div>
            <div><dt>Username</dt><dd>@{field('username') || 'rider'}</dd></div>
          </dl>
          <p className="account-note">Need to change these details? Message PFH on Instagram or WhatsApp.</p>
        </form>
      </section>
    </main>
  );
}
