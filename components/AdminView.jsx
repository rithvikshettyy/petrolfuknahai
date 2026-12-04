'use client';
import { ImagePlus, LoaderCircle, Plus, RectangleHorizontal, RectangleVertical, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FormMessage from './FormMessage';
import { PFH, PFH_CONFIG } from '@/lib/pfh';
import DatePicker from './DatePicker';
import ImageCropper from './ImageCropper';

// Real protection lives in Supabase (supabase-admin.sql). This page only decides what to show.

const STATUSES = [
  { value: 'upcoming', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];
const TABS = [
  { key: 'live', label: 'Live', match: ride => ride.status === 'upcoming' && !isPast(ride) },
  { key: 'draft', label: 'Drafts', match: ride => ride.status === 'draft' },
  { key: 'past', label: 'Past & cancelled', match: ride => ['completed', 'cancelled'].includes(ride.status) || (ride.status === 'upcoming' && isPast(ride)) },
];
const EMPTY = { title: '', date: '', location: '', description: '', registration_url: '', status: 'upcoming', thumbnail_url: '', thumbnail_orientation: 'horizontal' };
// Crop shapes and saved sizes for ride thumbnails; the home page cards use the same ratios.
const ORIENTATIONS = {
  horizontal: { label: 'Horizontal', aspect: 16 / 9, output: { width: 1600, height: 900 }, Icon: RectangleHorizontal },
  vertical: { label: 'Vertical', aspect: 4 / 5, output: { width: 1080, height: 1350 }, Icon: RectangleVertical },
};
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MISSING_COLUMN = /thumbnail_(url|orientation)/;

function isPast(ride) {
  if (!ride.date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(ride.date) < today;
}

// The picker works in local time (YYYY-MM-DDTHH:mm) without a zone; the database stores timestamptz.
function toLocalInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatWhen(value) {
  if (!value) return 'Date to be announced';
  return new Date(value).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function validUrl(value) {
  if (!value) return true;
  try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; }
}

// Dev-only sample data: open /admin/?preview while running `npm run dev`.
const isPreview = () => process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('preview');
const inDays = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 30, 0, 0); return d.toISOString(); };
const PREVIEW_RIDES = [
  { id: 'p1', title: 'Sunrise run to Lonavala', date: inDays(9, 5), location: 'Meet at Sion Circle', description: 'Easy pace, breakfast at the top.', registration_url: '', status: 'upcoming' },
  { id: 'p2', title: 'Night ride: Marine Drive loop', date: inDays(16, 22), location: 'Nariman Point', description: '', registration_url: 'https://example.com/register', status: 'upcoming' },
  { id: 'p3', title: 'Konkan coast weekender', date: inDays(40, 6), location: 'Panvel toll plaza', description: 'Two days, overnight stay in Alibaug. Details soon.', registration_url: '', status: 'draft' },
  { id: 'p4', title: 'Monsoon run to Malshej', date: inDays(-60, 6), location: 'Thane', description: '', registration_url: '', status: 'completed' },
];

export default function AdminView() {
  const router = useRouter();
  // access: 'checking' | 'admin' | 'denied' | 'error'
  const [access, setAccess] = useState('checking');
  const [preview, setPreview] = useState(false);
  const [rides, setRides] = useState([]);
  const [tab, setTab] = useState('live');
  const [editorKey, setEditorKey] = useState(0); // remounts the date picker per opened ride
  const [editing, setEditing] = useState(null); // null = closed, {} with id = edit, without id = new
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [formMessage, setFormMessage] = useState(null);
  // Thumbnail: the original file is kept so switching orientation can re-crop it.
  const [thumbOriginal, setThumbOriginal] = useState(null);
  const [cropping, setCropping] = useState(null); // { file, orientation }
  const [thumbUploading, setThumbUploading] = useState(false);

  const loadRides = useCallback(async () => {
    const token = await PFH.accessToken();
    const rows = await PFH.request('/rest/v1/rides?select=*&order=date.desc.nullsfirst', { token });
    setRides(Array.isArray(rows) ? rows : []);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (isPreview()) { setPreview(true); setRides(PREVIEW_RIDES); setAccess('admin'); return; }
      try {
        const user = await PFH.user();
        if (!active) return;
        if (!user) { router.replace('/login/'); return; }
        const token = await PFH.accessToken();
        const admin = await PFH.request('/rest/v1/rpc/is_admin', { method: 'POST', token, body: {} }).catch(() => false);
        if (!active) return;
        if (admin !== true) { setAccess('denied'); return; }
        await loadRides();
        if (active) setAccess('admin');
      } catch (error) {
        if (active) { setAccess('error'); setMessage({ text: error.message, type: 'error' }); }
      }
    })();
    return () => { active = false; };
  }, [router, loadRides]);

  function openEditor(ride) {
    setEditorKey(k => k + 1);
    setEditing(ride || {});
    setForm(ride ? {
      ...EMPTY, ...ride, date: toLocalInput(ride.date), description: ride.description || '', location: ride.location || '',
      registration_url: ride.registration_url || '', thumbnail_url: ride.thumbnail_url || '', thumbnail_orientation: ride.thumbnail_orientation || 'horizontal',
    } : EMPTY);
    setThumbOriginal(null);
    setFormMessage(null);
  }

  const setField = key => event => setForm(value => ({ ...value, [key]: event.target.value }));

  function onThumbChange(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type) || file.size > 20 * 1024 * 1024) {
      setFormMessage({ text: 'Choose a JPG, PNG or WebP image under 20 MB.', type: 'error' });
      return;
    }
    setThumbOriginal(file);
    setCropping({ file, orientation: form.thumbnail_orientation });
  }

  function setOrientation(orientation) {
    if (orientation === form.thumbnail_orientation) return;
    setForm(f => ({ ...f, thumbnail_orientation: orientation }));
    // Re-crop the original for the new shape when we still have it in this session.
    if (thumbOriginal) setCropping({ file: thumbOriginal, orientation });
  }

  async function uploadThumb(file) {
    setCropping(null);
    setFormMessage(null);
    if (preview) { setForm(f => ({ ...f, thumbnail_url: URL.createObjectURL(file) })); return; }
    setThumbUploading(true);
    try {
      const token = await PFH.accessToken();
      if (!token) throw new Error('Your session has expired. Please log in again.');
      const path = crypto.randomUUID() + '.' + (file.type === 'image/webp' ? 'webp' : 'jpg');
      await PFH.request('/storage/v1/object/ride-thumbnails/' + path, {
        method: 'POST', token, body: file, headers: { 'Content-Type': file.type, 'x-upsert': 'false' },
      });
      setForm(f => ({ ...f, thumbnail_url: PFH_CONFIG.url + '/storage/v1/object/public/ride-thumbnails/' + path }));
    } catch (error) {
      const noBucket = /bucket not found/i.test(error.message);
      setFormMessage({ text: noBucket ? 'Thumbnails aren’t set up yet. Run supabase-ride-thumbnails.sql in Supabase first.' : 'Thumbnail upload failed: ' + error.message, type: 'error' });
    } finally {
      setThumbUploading(false);
    }
  }

  // One place for every write, so preview mode and the real database behave the same in the UI.
  async function write(kind, ride, values) {
    if (preview) {
      if (kind === 'insert') return { ...values, id: 'p' + Date.now() };
      if (kind === 'update') return { ...ride, ...values };
      return null;
    }
    const token = await PFH.accessToken();
    if (!token) throw new Error('Your session has expired. Please log in again.');
    const path = '/rest/v1/rides' + (kind === 'insert' ? '' : '?id=eq.' + encodeURIComponent(ride.id));
    const method = { insert: 'POST', update: 'PATCH', delete: 'DELETE' }[kind];
    const rows = await PFH.request(path, { method, token, body: values, headers: { Prefer: 'return=representation' } });
    if (!Array.isArray(rows) || rows.length !== 1) throw new Error('The change was not saved. Check that your account still has admin access.');
    return kind === 'delete' ? null : rows[0];
  }

  async function onSave(event) {
    event.preventDefault();
    const values = {
      title: form.title.trim(),
      date: form.date ? new Date(form.date).toISOString() : null,
      location: form.location.trim() || null,
      description: form.description.trim() || null,
      registration_url: form.registration_url.trim() || null,
      status: form.status,
    };
    // Only send thumbnail columns when they matter, so saving still works before the thumbnail SQL is run.
    if (form.thumbnail_url || 'thumbnail_url' in editing) {
      values.thumbnail_url = form.thumbnail_url || null;
      values.thumbnail_orientation = form.thumbnail_orientation;
    }
    if (!values.title) { setFormMessage({ text: 'Give the ride a title.', type: 'error' }); return; }
    if (!validUrl(values.registration_url)) { setFormMessage({ text: 'The registration link must start with https://', type: 'error' }); return; }
    if (thumbUploading) { setFormMessage({ text: 'Wait for the thumbnail to finish uploading.', type: 'error' }); return; }
    setBusy(true);
    try {
      const saved = await write(editing.id ? 'update' : 'insert', editing, values);
      setRides(list => editing.id ? list.map(r => (r.id === saved.id ? saved : r)) : [saved, ...list]);
      setEditing(null);
      setMessage({ text: `“${saved.title}” ${editing.id ? 'updated' : 'created'}${preview ? ' (preview only)' : ''}.`, type: 'success' });
    } catch (error) {
      const text = MISSING_COLUMN.test(error.message) ? 'Thumbnails aren’t set up yet. Run supabase-ride-thumbnails.sql in Supabase first.' : error.message;
      setFormMessage({ text, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(ride, status) {
    setBusy(true);
    try {
      const saved = await write('update', ride, { status });
      setRides(list => list.map(r => (r.id === saved.id ? saved : r)));
      setMessage({ text: `“${ride.title}” marked ${STATUSES.find(s => s.value === status).label.toLowerCase()}.`, type: 'success' });
    } catch (error) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(ride) {
    if (!window.confirm(`Delete “${ride.title}” for good? Riders will no longer see it. This can’t be undone.`)) return;
    setBusy(true);
    try {
      await write('delete', ride);
      setRides(list => list.filter(r => r.id !== ride.id));
      if (editing?.id === ride.id) setEditing(null);
      setMessage({ text: `“${ride.title}” deleted.`, type: 'success' });
    } catch (error) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  if (access === 'checking') {
    return <main className="admin admin-center"><p className="form-message">Checking your admin access…</p></main>;
  }
  if (access !== 'admin') {
    return (
      <main className="admin admin-center">
        <div className="admin-denied">
          <p className="eyebrow"><span className="tiny-line"></span> ADMIN</p>
          <h1>{access === 'denied' ? <>CREW<br /><span>ONLY.</span></> : <>SOMETHING<br /><span>BROKE.</span></>}</h1>
          <p>{access === 'denied'
            ? 'This page is for PFH admins. If you run rides for the crew, ask an admin to give your account access.'
            : (message?.text || 'Could not load the admin page.') + ' Refresh to try again.'}</p>
          <Link className="button red" href="/profile/">BACK TO YOUR DASHBOARD</Link>
        </div>
      </main>
    );
  }

  const counts = Object.fromEntries(TABS.map(t => [t.key, rides.filter(t.match).length]));
  const shown = rides.filter(TABS.find(t => t.key === tab).match);
  if (tab === 'live' || tab === 'draft') shown.sort((a, b) => new Date(a.date || '9999') - new Date(b.date || '9999'));
  const nextLive = rides.filter(TABS[0].match).sort((a, b) => new Date(a.date || '9999') - new Date(b.date || '9999'))[0];

  return (
    <main className="admin">
      {preview && <p className="admin-preview">PREVIEW MODE · sample data, nothing is saved</p>}
      <section className="admin-head">
        <div>
          <p className="eyebrow"><span className="tiny-line"></span> PFH ADMIN</p>
          <h1>RIDE<br /><span>CONTROL.</span></h1>
        </div>
        <div className="admin-stats">
          <div><strong>{counts.live}</strong><span>Live rides</span></div>
          <div><strong>{counts.draft}</strong><span>Drafts</span></div>
          <div className="admin-next"><span>Next up</span><strong>{nextLive ? nextLive.title : 'Nothing scheduled'}</strong>{nextLive && <em>{formatWhen(nextLive.date)}</em>}</div>
        </div>
      </section>

      <FormMessage id="adminMessage" message={message} />

      <div className={'admin-layout' + (editing ? ' editing' : '')}>
        <section className="admin-list" aria-label="Rides">
          <div className="admin-toolbar">
            <div className="admin-tabs" role="tablist">
              {TABS.map(t => (
                <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)} type="button">
                  {t.label} <span>{counts[t.key]}</span>
                </button>
              ))}
            </div>
            <button className="button red" type="button" onClick={() => openEditor(null)}>NEW RIDE <Plus className="button-icon" aria-hidden="true" /></button>
          </div>

          {shown.length === 0 && (
            <div className="admin-empty">
              <p>{tab === 'live' ? 'No rides are live. Riders see “Something good is around the bend” on the home page.' : tab === 'draft' ? 'No drafts. Save a ride as a draft to finish it later without riders seeing it.' : 'Nothing here yet.'}</p>
            </div>
          )}

          <ul className="admin-rides">
            {shown.map(ride => (
              <li key={ride.id} className={'admin-ride' + (editing?.id === ride.id ? ' selected' : '')}>
                <div className="admin-ride-date">
                  {ride.date ? (
                    <>
                      <strong>{new Date(ride.date).getDate()}</strong>
                      <span>{new Date(ride.date).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</span>
                    </>
                  ) : <span>TBA</span>}
                </div>
                <div className="admin-ride-body">
                  <div className="admin-ride-title">
                    <h3>{ride.title}</h3>
                    <span className={'status-pill ' + ride.status}>{(STATUSES.find(s => s.value === ride.status) || { label: ride.status }).label}</span>
                  </div>
                  <p>{formatWhen(ride.date)}{ride.location ? ' · ' + ride.location : ''}</p>
                  {ride.description && <p className="admin-ride-desc">{ride.description}</p>}
                  <div className="admin-ride-actions">
                    <button type="button" onClick={() => openEditor(ride)} disabled={busy}>Edit</button>
                    {ride.status === 'draft' && <button type="button" onClick={() => setStatus(ride, 'upcoming')} disabled={busy}>Publish</button>}
                    {ride.status === 'upcoming' && <button type="button" onClick={() => setStatus(ride, 'completed')} disabled={busy}>Mark completed</button>}
                    {ride.status === 'upcoming' && <button type="button" onClick={() => setStatus(ride, 'cancelled')} disabled={busy}>Cancel ride</button>}
                    {['completed', 'cancelled'].includes(ride.status) && <button type="button" onClick={() => setStatus(ride, 'upcoming')} disabled={busy}>Restore</button>}
                    <button type="button" className="danger" onClick={() => onDelete(ride)} disabled={busy}>Delete</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {editing && (
          <aside className="admin-editor" aria-label={editing.id ? 'Edit ride' : 'New ride'}>
            <div className="admin-editor-head">
              <h2>{editing.id ? 'EDIT RIDE' : 'NEW RIDE'}</h2>
              <button type="button" className="admin-close" onClick={() => setEditing(null)} aria-label="Close editor"><X aria-hidden="true" /></button>
            </div>
            <form onSubmit={onSave}>
              <label>Title<input value={form.title} onChange={setField('title')} placeholder="Sunrise run to Lonavala" maxLength={120} required /></label>
              <DatePicker
                key={editorKey}
                label="Date & meetup time"
                withTime
                defaultValue={form.date}
                minYear={new Date().getFullYear() - 1}
                yearsAhead={3}
                placeholder="Pick a date and time"
                onChange={value => setForm(f => ({ ...f, date: value }))}
              />
              <fieldset className="admin-thumb">
                <legend>Thumbnail <em>(optional)</em></legend>
                <div className="admin-thumb-orient" role="radiogroup" aria-label="Thumbnail orientation">
                  {Object.entries(ORIENTATIONS).map(([key, { label, Icon }]) => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={form.thumbnail_orientation === key}
                      onClick={() => setOrientation(key)}
                      disabled={thumbUploading}
                    >
                      <Icon aria-hidden="true" /> {label}
                    </button>
                  ))}
                </div>
                <div className={'admin-thumb-frame ' + form.thumbnail_orientation} style={{ aspectRatio: String(ORIENTATIONS[form.thumbnail_orientation].aspect) }}>
                  {form.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- storage or local blob URL
                    <img src={form.thumbnail_url} alt="Ride thumbnail" />
                  ) : (
                    <label className="admin-thumb-empty">
                      <ImagePlus aria-hidden="true" />
                      <span>Add thumbnail</span>
                      <small>{form.thumbnail_orientation === 'vertical' ? '4:5 poster, shown full-bleed on the ride card' : '16:9 banner, shown above the ride details'}</small>
                      <input className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={onThumbChange} disabled={thumbUploading} />
                    </label>
                  )}
                  {thumbUploading && <span className="admin-thumb-busy"><LoaderCircle className="spin" aria-hidden="true" /> Uploading…</span>}
                </div>
                {form.thumbnail_url && !thumbUploading && (
                  <div className="admin-thumb-actions">
                    <label className="admin-thumb-replace">
                      <ImagePlus aria-hidden="true" /> Replace
                      <input className="visually-hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={onThumbChange} />
                    </label>
                    <button type="button" className="danger" onClick={() => { setForm(f => ({ ...f, thumbnail_url: '' })); setThumbOriginal(null); }}>
                      <Trash2 aria-hidden="true" /> Remove
                    </button>
                  </div>
                )}
              </fieldset>
              <label>Meeting point<input value={form.location} onChange={setField('location')} placeholder="Sion Circle, 5:30 AM" maxLength={160} /></label>
              <label>Details<textarea rows={4} value={form.description} onChange={setField('description')} placeholder="Route, pace, stops, what to bring…" maxLength={1000} /></label>
              <label>Registration link <em>(optional)</em><input type="url" value={form.registration_url} onChange={setField('registration_url')} placeholder="https://…" /></label>
              <p className="admin-hint">Without a link, riders are sent to the WhatsApp group.</p>
              <fieldset className="admin-status">
                <legend>Visibility</legend>
                {STATUSES.map(s => (
                  <label key={s.value} className={form.status === s.value ? 'checked' : ''}>
                    <input type="radio" name="status" value={s.value} checked={form.status === s.value} onChange={setField('status')} />
                    {s.label}
                  </label>
                ))}
              </fieldset>
              <p className="admin-hint">Only <strong>Published</strong> rides with a date from today onward show on the website.</p>
              <div className="admin-editor-actions">
                <button className="button red" type="submit" disabled={busy}>{busy ? 'SAVING…' : editing.id ? 'SAVE CHANGES' : 'CREATE RIDE'}</button>
                <button className="text-link" type="button" onClick={() => setEditing(null)}>Cancel</button>
              </div>
              <FormMessage id="editorMessage" message={formMessage} />
            </form>
          </aside>
        )}
      </div>
      {cropping && (
        <ImageCropper
          file={cropping.file}
          title={`Crop ${ORIENTATIONS[cropping.orientation].label.toLowerCase()} thumbnail`}
          aspect={ORIENTATIONS[cropping.orientation].aspect}
          output={ORIENTATIONS[cropping.orientation].output}
          onCancel={() => setCropping(null)}
          onConfirm={uploadThumb}
        />
      )}
    </main>
  );
}
