'use client';
import { ArrowRight, KeyRound, Monitor, Moon, Sun, LoaderCircle, LogIn, LogOut, MessageCircle, UserPen } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { INSTAGRAM_URL, PFH } from '@/lib/pfh';
import { joinedLabel } from '@/lib/riders';
import { applyTheme, savedTheme, setTheme } from '@/lib/theme';

const THEMES = [
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'system', label: 'Match device', Icon: Monitor },
];

const PREVIEW_USER = { email: 'rider@example.com', created_at: '2026-03-01T00:00:00Z', user_metadata: { username: 'aadida7', hide_from_community: false } };
const isPreview = () => process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('preview');

export default function SettingsView() {
  const router = useRouter();
  // state: 'loading' | 'ready' | 'signed_out'
  const [state, setState] = useState('loading');
  const [user, setUser] = useState(null);
  const [visible, setVisible] = useState(true);
  const [status, setStatus] = useState(null); // { text, type, busy }
  const [theme, setThemeChoice] = useState('dark');

  useEffect(() => {
    setThemeChoice(savedTheme());
    // When following the device, switch live if the device theme changes.
    const media = matchMedia('(prefers-color-scheme: light)');
    const onChange = () => { if (savedTheme() === 'system') applyTheme('system'); };
    media.addEventListener('change', onChange);
    const onTheme = event => setThemeChoice(event.detail);
    window.addEventListener('pfh:theme', onTheme);
    return () => { media.removeEventListener('change', onChange); window.removeEventListener('pfh:theme', onTheme); };
  }, []);

  function chooseTheme(next) {
    setThemeChoice(next);
    setTheme(next);
  }

  useEffect(() => {
    let active = true;
    if (isPreview()) { setUser(PREVIEW_USER); setState('ready'); return; }
    if (!PFH.session()?.access_token) { setState('signed_out'); return; }
    PFH.user()
      .then(found => {
        if (!active) return;
        if (!found) { setState('signed_out'); return; }
        setUser(found);
        setVisible(found.user_metadata?.hide_from_community !== true);
        setState('ready');
      })
      .catch(() => { if (active) setState('signed_out'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!status || status.busy || status.type === 'error') return;
    const timer = setTimeout(() => setStatus(null), 5000);
    return () => clearTimeout(timer);
  }, [status]);

  // Saves straight away; rolls back if the server refuses.
  async function toggleVisible(next) {
    setVisible(next);
    if (isPreview()) { setStatus({ text: 'Preview mode: nothing was saved.' }); return; }
    setStatus({ text: 'Saving…', busy: true });
    try {
      const merged = { ...(user.user_metadata || {}), hide_from_community: !next };
      await PFH.updateMetadata(merged);
      setUser(u => ({ ...u, user_metadata: merged }));
      window.dispatchEvent(new CustomEvent('pfh:profile', { detail: { hide_from_community: !next } }));
      setStatus({ text: next ? 'You’re visible in the community.' : 'You’re hidden from the community.', type: 'success' });
    } catch (error) {
      setVisible(!next);
      setStatus({ text: 'Could not save: ' + error.message, type: 'error' });
    }
  }

  async function logout() {
    try { await PFH.logout(); } catch { /* Local logout still completes. */ }
    router.push('/login/');
  }

  if (state === 'loading') return <main className="community-page settings-page"><p className="community-note">Loading your settings…</p></main>;

  if (state === 'signed_out') {
    return (
      <main className="community-page settings-page">
        <section className="community-gate">
          <h2>Log in first.</h2>
          <p>Your account settings are available once you’re logged in.</p>
          <div className="community-gate-actions">
            <Link className="button red" href="/login/">LOG IN <LogIn className="button-icon" aria-hidden="true" /></Link>
          </div>
        </section>
      </main>
    );
  }

  const username = user.user_metadata?.username;

  return (
    <main className="community-page settings-page">
      <header className="settings-head">
        <p className="eyebrow"><span className="tiny-line"></span> YOUR ACCOUNT</p>
        <h1>SETTINGS.</h1>
      </header>

      <section className="settings-card" aria-labelledby="settings-account">
        <h2 id="settings-account">Account</h2>
        <dl className="settings-facts">
          <div><dt>Email</dt><dd>{user.email || '—'}</dd></div>
          <div><dt>Username</dt><dd>{username ? '@' + username : '—'}</dd></div>
          <div><dt>Member since</dt><dd>{joinedLabel(user.created_at) || '—'}</dd></div>
        </dl>
        <div className="settings-actions">
          <Link className="button outline" href="/profile/#edit">EDIT PROFILE <UserPen className="button-icon" aria-hidden="true" /></Link>
          <Link className="button outline" href="/reset/?change=1">CHANGE PASSWORD <KeyRound className="button-icon" aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="settings-card" aria-labelledby="settings-appearance">
        <h2 id="settings-appearance">Appearance</h2>
        <p className="settings-note">Choose how PFH looks on this device.</p>
        <div className="theme-options" role="radiogroup" aria-labelledby="settings-appearance">
          {THEMES.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={theme === id}
              className={'theme-option ' + id}
              onClick={() => chooseTheme(id)}
            >
              <span className="theme-swatch" aria-hidden="true"><span /><span /><span /></span>
              <span className="theme-label"><Icon aria-hidden="true" /> {label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="settings-card" aria-labelledby="settings-privacy">
        <h2 id="settings-privacy">Privacy</h2>
        <label className="community-toggle">
          <input type="checkbox" checked={visible} disabled={status?.busy} onChange={e => toggleVisible(e.target.checked)} />
          <span>
            <strong>Show me in the PFH community</strong>
            <small>Other signed-in riders can see your name, username, city, bike, bio, photos and follower count. Never your email or date of birth.</small>
          </span>
        </label>
        {status && (
          <p className={'settings-status' + (status.type ? ' ' + status.type : '')} role="status">
            {status.busy && <LoaderCircle className="spin" aria-hidden="true" />} {status.text}
          </p>
        )}
        {username && visible && (
          <Link className="text-link settings-link" href={'/rider/?u=' + encodeURIComponent(username)}>
            See your public rider page <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </section>

      <section className="settings-card" aria-labelledby="settings-session">
        <h2 id="settings-session">Session</h2>
        <p className="settings-note">Log out of PFH on this device.</p>
        <div className="settings-actions">
          <button type="button" className="button outline" onClick={logout}>LOG OUT <LogOut className="button-icon" aria-hidden="true" /></button>
        </div>
      </section>

      <section className="settings-card danger" aria-labelledby="settings-delete">
        <h2 id="settings-delete">Delete account</h2>
        <p className="settings-note">Want your account and photos removed? Message the PFH crew and we’ll delete everything for you.</p>
        <div className="settings-actions">
          <a className="button outline" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            DM PFH ON INSTAGRAM <MessageCircle className="button-icon" aria-hidden="true" /><span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
      </section>
    </main>
  );
}
