'use client';
import { ArrowRight, ArrowUpRight, Camera, Check, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CityInput from './CityInput';
import FollowList from './FollowList';
import { normalizeCity } from '@/lib/cities';
import { isUsernameAvailable, looksLikeTaken, TAKEN_MESSAGE } from '@/lib/usernames';
import DatePicker from './DatePicker';
import FormMessage from './FormMessage';
import ImageCropper from './ImageCropper';
import Calligraphy from './Calligraphy';
import { upcomingRides, rideDate, registrationUrl } from './Rides';
import { PFH, PFH_CONFIG, WHATSAPP_URL, INSTAGRAM_URL } from '@/lib/pfh';
import { useAuthCallback } from '@/lib/useAuthCallback';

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
const DETAIL_KEYS = ['full_name', 'username', 'city', 'bike_name', 'bike_cc', 'date_of_birth'];
const detailsFrom = data => Object.fromEntries(DETAIL_KEYS.map(key => [key, data?.[key] == null ? '' : String(data[key])]));
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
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
  const [hidden, setHidden] = useState(false);
  const [followCounts, setFollowCounts] = useState(null); // { followers, following } from FollowList
  const [details, setDetails] = useState(detailsFrom(null));
  const [dbColumns, setDbColumns] = useState([]);
  const [avatarStatus, setAvatarStatus] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [nextRide, setNextRide] = useState(null);
  const [rideState, setRideState] = useState('loading');
  const [isAdmin, setIsAdmin] = useState(false);
  const avatarInput = useRef(null);
  const [bikePreview, setBikePreview] = useState(null);
  const [bikeStatus, setBikeStatus] = useState(null);
  // The photo being cropped: { kind: 'avatar' | 'bike', file }.
  const [crop, setCrop] = useState(null);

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
      setDetails(detailsFrom(PREVIEW_USER.user_metadata));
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
          if (Array.isArray(rows) && rows[0]) {
            // The profiles row wins over sign-up metadata, except for blank columns.
            const filled = Object.fromEntries(Object.entries(rows[0]).filter(([, v]) => v !== null && v !== ''));
            loaded = { ...metadata, ...filled };
            fromDatabase = true;
            if (active) setDbColumns(Object.keys(rows[0]));
          }
        } catch { /* Auth metadata is a valid source for the rider's own details if the optional profiles table is unavailable. */ }
        if (!active) return;
        setCurrentUser(user);
        setProfile(loaded);
        setDatabaseProfile(fromDatabase);
        setBio(loaded.bio || '');
        setHidden(loaded.hide_from_community === true);
        setDetails(detailsFrom(loaded));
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
  useEffect(() => () => { if (bikePreview) URL.revokeObjectURL(bikePreview); }, [bikePreview]);

  // Photo notices fade after 5s; errors and "Uploading…" stay until they change.
  useEffect(() => {
    if (!bikeStatus || bikeStatus.type === 'error' || bikeStatus.text === 'Uploading…') return;
    const timer = setTimeout(() => setBikeStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [bikeStatus]);
  useEffect(() => {
    if (!avatarStatus || avatarStatus.type === 'error' || avatarStatus.text === 'Uploading…') return;
    const timer = setTimeout(() => setAvatarStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [avatarStatus]);

  async function onLogout() {
    setLoggingOut(true);
    try { await PFH.logout(); } catch { /* A local logout still completes if the service is unavailable. */ }
    router.push('/login/');
  }

  // Originals can be large; the cropper re-encodes them well under the 5 MB storage limit.
  const MAX_ORIGINAL = 20 * 1024 * 1024;

  function onAvatarChange(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!AVATAR_TYPES[file.type] || file.size > MAX_ORIGINAL) {
      setAvatarStatus({ text: 'Choose a JPG, PNG or WebP image smaller than 20 MB.', type: 'error' });
      return;
    }
    setCrop({ kind: 'avatar', file });
  }

  // Like the bike photo, the profile photo saves as soon as it is cropped.
  async function uploadAvatar(file) {
    setAvatarFailed(false);
    setPreviewUrl(URL.createObjectURL(file));
    if (isPreview()) { setAvatarStatus({ text: 'Preview mode: not uploaded.' }); return; }
    setAvatarStatus({ text: 'Uploading…' });
    try {
      const token = await PFH.accessToken();
      if (!token) throw new Error('Your session has expired. Please log in again.');
      await persist({ avatar_url: await uploadImage(file, 'avatar', token) }, token);
      setAvatarStatus({ text: 'Photo saved.', type: 'success' });
    } catch (error) {
      setPreviewUrl(null);
      setAvatarStatus({ text: 'Upload failed: ' + error.message, type: 'error' });
    }
  }

  // Saves fields to the profiles row (only columns it has) and always to auth metadata.
  async function persist(updates, token) {
    if (databaseProfile) {
      const rowUpdates = Object.fromEntries(Object.entries(updates).filter(([key]) => dbColumns.includes(key)));
      if (Object.keys(rowUpdates).length) {
        const saved = await PFH.request('/rest/v1/profiles?id=eq.' + encodeURIComponent(currentUser.id), {
          method: 'PATCH', token, body: rowUpdates, headers: { Prefer: 'return=representation' },
        });
        if (!Array.isArray(saved) || saved.length !== 1) throw new Error('Your profile could not be updated. Please try again or contact PFH.');
      }
    }
    const merged = { ...(currentUser.user_metadata || {}), ...updates };
    await PFH.updateMetadata(merged);
    setCurrentUser(user => ({ ...user, user_metadata: merged }));
    window.dispatchEvent(new CustomEvent('pfh:profile', { detail: updates }));
    setProfile(value => ({ ...value, ...updates }));
  }

  async function uploadImage(file, prefix, token) {
    const path = currentUser.id + '/' + prefix + '-' + crypto.randomUUID() + '.' + AVATAR_TYPES[file.type];
    await PFH.request('/storage/v1/object/rider-avatars/' + path, {
      method: 'POST', token, body: file, headers: { 'Content-Type': file.type, 'x-upsert': 'false' },
    });
    return PFH_CONFIG.url + '/storage/v1/object/public/rider-avatars/' + path;
  }

  // The bike photo uploads as soon as it is chosen; no separate save step.
  function onBikeChange(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!AVATAR_TYPES[file.type] || file.size > MAX_ORIGINAL) {
      setBikeStatus({ text: 'Use a JPG, PNG or WebP under 20 MB.', type: 'error' });
      return;
    }
    setBikeStatus(null);
    setCrop({ kind: 'bike', file });
  }

  async function uploadBike(file) {
    setBikePreview(URL.createObjectURL(file));
    if (isPreview()) { setBikeStatus({ text: 'Preview mode: not uploaded.' }); return; }
    setBikeStatus({ text: 'Uploading…' });
    try {
      const token = await PFH.accessToken();
      if (!token) throw new Error('Your session has expired. Please log in again.');
      await persist({ bike_photo_url: await uploadImage(file, 'bike', token) }, token);
      setBikeStatus({ text: 'Bike photo saved.', type: 'success' });
    } catch (error) {
      setBikePreview(null);
      setBikeStatus({ text: 'Upload failed: ' + error.message, type: 'error' });
    }
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const clean = Object.fromEntries(Object.entries(details).map(([k, v]) => [k, v.trim()]));
    const problem =
      !clean.full_name ? 'Please enter your full name.'
      : !/^[A-Za-z0-9_]{3,30}$/.test(clean.username) ? 'Usernames are 3–30 letters, numbers or underscores.'
      : !clean.bike_name ? 'Please enter your bike name.'
      : !/^\d+$/.test(clean.bike_cc) || +clean.bike_cc < 1 || +clean.bike_cc > 10000 ? 'Enter an engine capacity between 1 and 10000 CC.'
      : !clean.city ? 'Please enter your city.'
      : !clean.date_of_birth ? 'Please pick your date of birth.'
      : clean.date_of_birth > todayIso() ? 'Your date of birth must be in the past.'
      : null;
    if (problem) { setSaveMessage({ text: problem, type: 'error' }); return; }
    const detailUpdates = { ...clean, city: normalizeCity(clean.city), bike_cc: Number(clean.bike_cc) };
    if (isPreview()) {
      setProfile(value => ({ ...value, ...detailUpdates, bio: bio.trim(), hide_from_community: hidden }));
      setSaveMessage({ text: 'Preview mode: nothing was saved.', type: 'success' });
      return;
    }
    const usernameChanged = clean.username.toLowerCase() !== (profile.username || '').toLowerCase();
    setSaving(true);
    setSaveMessage({ text: 'Saving your rider profile…' });
    try {
      const token = await PFH.accessToken();
      if (!token) throw new Error('Your session has expired. Please log in again.');
      if (usernameChanged && !(await isUsernameAvailable(clean.username))) throw Object.assign(new Error(TAKEN_MESSAGE), { code: '23505' });
      await persist({ ...detailUpdates, bio: bio.trim(), hide_from_community: hidden }, token);
      setSaveMessage({ text: 'Your rider profile has been saved!', type: 'success' });
    } catch (error) {
      // If an upload succeeded but saving failed, the object is retained for retry/administrator cleanup.
      const taken = usernameChanged && looksLikeTaken(error);
      setSaveMessage({ text: taken ? 'That username is already taken. Try another one.' : 'Could not save your profile: ' + error.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  const setDetail = key => event => setDetails(d => ({ ...d, [key]: event.target.value }));
  const saved = detailsFrom(profile);
  const dirty = Boolean(profile) && (DETAIL_KEYS.some(key => details[key].trim() !== saved[key]) || bio.trim() !== (profile.bio || '') || hidden !== (profile.hide_from_community === true));
  function resetDetails() { setDetails(saved); setBio(profile.bio || ''); setHidden(profile.hide_from_community === true); setSaveMessage(null); }
  const picture = previewUrl || (avatarFailed ? DEFAULT_AVATAR : safeImage(profile?.avatar_url));
  const field = key => profile?.[key] || '';
  const avatarUploading = avatarStatus?.text === 'Uploading…';
  const bikeUploading = bikeStatus?.text === 'Uploading…';
  const savedBike = profile?.bike_photo_url ? safeImage(profile.bike_photo_url) : null;
  const bikePhoto = bikePreview || (savedBike !== DEFAULT_AVATAR ? savedBike : null);
  const initials = field('full_name').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'PFH';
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
            {field('city') && <span>{normalizeCity(field('city'))}</span>}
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
            {picture === DEFAULT_AVATAR ? (
              <label htmlFor="avatarInput" className="avatar avatar-empty" id="profilePicture" aria-label="No photo yet. Add a rider photo">
                <span aria-hidden="true">{initials}</span>
                <span className="avatar-badge" aria-hidden="true"><Camera /></span>
              </label>
            ) : (
              <img className="avatar" id="profilePicture" src={picture} alt="Your rider avatar" onError={() => setAvatarFailed(true)} />
            )}
            <label htmlFor="avatarInput" className="upload-control">{avatarUploading ? 'UPLOADING…' : picture === DEFAULT_AVATAR ? 'ADD PHOTO' : 'CHANGE PHOTO'}</label>
            <input id="avatarInput" ref={avatarInput} className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={onAvatarChange} disabled={avatarUploading} />
            {avatarStatus && !avatarUploading && (
              <p className={'pass-photo-status' + (avatarStatus.type ? ' ' + avatarStatus.type : '')} role="status">{avatarStatus.text}</p>
            )}
          </div>
          <h2 id="displayName">{field('full_name') || 'PFH RIDER'}</h2>
          <p className="pass-handle" id="displayUsername">@{field('username') || 'rider'}</p>
          {followCounts && (
            <p className="rider-follow-counts pass-follow-counts">
              <a href="#pack-followers"><strong>{followCounts.followers}</strong> {followCounts.followers === 1 ? 'follower' : 'followers'}</a>
              <a href="#pack-following"><strong>{followCounts.following}</strong> following</a>
            </p>
          )}
          <dl className="pass-details">
            <div><dt>Machine</dt><dd>{field('bike_name') || '—'}</dd></div>
            <div><dt>Engine</dt><dd>{profile.bike_cc ? `${profile.bike_cc} CC` : '—'}</dd></div>
            <div><dt>Home city</dt><dd>{normalizeCity(field('city')) || '—'}</dd></div>
            <div><dt>Member since</dt><dd>{memberSince || '—'}</dd></div>
          </dl>
          <footer className="pass-foot">RIDE SAFE. RIDE TOGETHER.</footer>
        </article>

        <div className="dash-side">
          <article
            className={'dash-tile garage-tile' + (bikePhoto ? ' has-photo' : '')}
            style={bikePhoto ? { '--bike-photo': `url(${JSON.stringify(bikePhoto)})` } : undefined}
          >
            <label
              className="garage-upload"
              aria-busy={bikeUploading}
              title={bikeUploading ? 'Uploading…' : bikePhoto ? 'Change bike photo' : 'Add bike photo'}
            >
              {bikeUploading ? <LoaderCircle className="spin" aria-hidden="true" /> : <Camera aria-hidden="true" />}
              <input
                className="visually-hidden"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label={bikePhoto ? 'Change bike photo' : 'Add bike photo'}
                onChange={onBikeChange}
                disabled={bikeUploading}
              />
            </label>
            {bikeStatus && bikeStatus.text !== 'Uploading…' && (
              <p className={'garage-status' + (bikeStatus.type ? ' ' + bikeStatus.type : '')} role="status">{bikeStatus.text}</p>
            )}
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

      <FollowList onCounts={setFollowCounts} />

      <section className="dash-edit" id="edit">
        <div className="dash-edit-intro">
          <p className="eyebrow"><span className="tiny-line"></span> EDIT PROFILE</p>
          <h2>YOUR<br /><span>DETAILS.</span></h2>
          <p>Keep your rider pass up to date: new bike, new city, new handle. Changes show on your pass as soon as you save.</p>
        </div>
        <form id="profileForm" onSubmit={onSubmit} noValidate>
          <div className="profile-form-grid">
            <label className="wide">Full name<input value={details.full_name} onChange={setDetail('full_name')} autoComplete="name" maxLength={100} required /></label>
            <label>Username
              <span className="input-prefix"><span aria-hidden="true">@</span><input value={details.username} onChange={setDetail('username')} autoComplete="username" minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" required /></span>
            </label>
            <CityInput value={details.city} onChange={city => setDetails(d => ({ ...d, city }))} />
            <label>Bike name<input value={details.bike_name} onChange={setDetail('bike_name')} placeholder="e.g. Yamaha R15" maxLength={100} required /></label>
            <label>Engine capacity (CC)<input type="number" inputMode="numeric" min="1" max="10000" step="1" value={details.bike_cc} onChange={setDetail('bike_cc')} required /></label>
            <div>
              <DatePicker key={profile.date_of_birth || 'none'} name="date_of_birth" label="Date of birth" defaultValue={details.date_of_birth} max={todayIso()} startYearsAgo={20} onChange={iso => setDetails(d => ({ ...d, date_of_birth: iso }))} />
            </div>
            <label className="wide">
              Rider bio
              <textarea name="bio" id="bio" rows={5} maxLength={500} placeholder="Your machine, your favourite roads, your riding story…" value={bio} onChange={event => setBio(event.target.value)} />
              <span className="bio-counter" id="bioCounter">{bio.length} / 500</span>
            </label>
          </div>
          <label className="community-toggle">
            <input type="checkbox" checked={!hidden} onChange={e => setHidden(!e.target.checked)} />
            <span>
              <strong>Show me in the PFH community</strong>
              <small>Other signed-in riders can see your name, username, city, bike, bio and photos. Never your email or date of birth.</small>
            </span>
          </label>
          <div className="profile-actions">
            <button className="button red" type="submit" disabled={saving}>{saving ? 'SAVING…' : <>SAVE CHANGES <Check className="button-icon" aria-hidden="true" /></>}</button>
            {dirty && !saving && <button className="text-link" type="button" onClick={resetDetails}>Discard changes</button>}
          </div>
          <FormMessage id="saveMessage" message={saveMessage} />
          <dl className="account-details">
            <div><dt>Email</dt><dd>{currentUser?.email}</dd></div>
          </dl>
          <p className="account-note">Need to change your login email? Message PFH on Instagram or WhatsApp.</p>
        </form>
      </section>
      {crop && (
        <ImageCropper
          file={crop.file}
          title={crop.kind === 'avatar' ? 'Crop your profile photo' : 'Crop your bike photo'}
          shape={crop.kind === 'avatar' ? 'circle' : 'rect'}
          aspect={crop.kind === 'avatar' ? 1 : 2}
          output={crop.kind === 'avatar' ? { width: 600, height: 600 } : { width: 1600, height: 800 }}
          onCancel={() => setCrop(null)}
          onConfirm={file => {
            const kind = crop.kind;
            setCrop(null);
            if (kind === 'avatar') uploadAvatar(file);
            else uploadBike(file);
          }}
        />
      )}
    </main>
  );
}
