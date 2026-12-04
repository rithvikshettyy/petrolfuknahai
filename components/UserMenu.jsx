'use client';
import { ChevronDown, LayoutDashboard, LogOut, Moon, Settings, ShieldCheck, Sun, UserPen, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PFH } from '@/lib/pfh';
import ThemeToggle from './ThemeToggle';
import NotificationBell from './NotificationBell';
import { resolveTheme, savedTheme, setTheme } from '@/lib/theme';

const PREVIEW = { full_name: 'Aaditya Naik', username: 'aadida7', avatar_url: '' };
const isPreview = () => process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('preview');

function safeAvatar(value) {
  try { const url = new URL(value); return ['https:', 'blob:'].includes(url.protocol) ? url.href : null; } catch { return null; }
}
const initialsOf = name => (name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'PFH';

// Header account control: the rider's photo (or initials) opening a small menu.
// Logged-out visitors see a theme toggle and `children` (the page's usual header link).
export default function UserMenu({ children }) {
  const router = useRouter();
  const [rider, setRider] = useState(null); // null = logged out / unknown
  const [isAdmin, setIsAdmin] = useState(false);
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [theme, setThemeState] = useState('dark'); // what is showing now: 'dark' | 'light'
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (isPreview()) { setRider(PREVIEW); setIsAdmin(true); return; }
    if (!PFH.session()?.access_token) return;
    PFH.user()
      .then(user => { if (active && user) setRider(user.user_metadata || {}); })
      .catch(() => {});
    PFH.accessToken()
      .then(token => token && PFH.request('/rest/v1/rpc/is_admin', { method: 'POST', token, body: {} }))
      .then(result => { if (active) setIsAdmin(result === true); })
      .catch(() => {});
    // The profile page announces saves so the header photo and name stay current.
    const onUpdate = event => { setRider(r => ({ ...(r || {}), ...event.detail })); setImgFailed(false); };
    window.addEventListener('pfh:profile', onUpdate);
    return () => { active = false; window.removeEventListener('pfh:profile', onUpdate); };
  }, []);

  useEffect(() => {
    if (!open) return;
    setThemeState(resolveTheme(savedTheme()));
    menuRef.current?.querySelector('[role=menuitem]')?.focus();
    const onDown = e => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = e => {
      if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      const items = [...(menuRef.current?.querySelectorAll('[role=menuitem]') || [])];
      if (!items.length) return;
      e.preventDefault();
      const i = items.indexOf(document.activeElement);
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
        : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  async function logout() {
    setOpen(false);
    try { await PFH.logout(); } catch { /* Local logout still completes. */ }
    setRider(null);
    router.push('/login/');
  }

  if (!rider) {
    return (
      <div className="header-guest">
        <ThemeToggle />
        {children}
      </div>
    );
  }

  const avatar = !imgFailed && safeAvatar(rider.avatar_url);
  const name = rider.full_name || 'PFH rider';
  const close = () => setOpen(false);

  return (
    <div className="header-account">
    <NotificationBell />
    <div className="user-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="user-menu-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        onClick={() => setOpen(o => !o)}
      >
        <span className="user-menu-avatar" aria-hidden="true">
          {avatar
            // eslint-disable-next-line @next/next/no-img-element -- remote storage image
            ? <img src={avatar} alt="" onError={() => setImgFailed(true)} />
            : initialsOf(rider.full_name)}
        </span>
        <ChevronDown className="user-menu-caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="user-menu-pop" role="menu" aria-label="Account" ref={menuRef}>
          <div className="user-menu-who">
            <span className="user-menu-avatar large" aria-hidden="true">
              {avatar
                // eslint-disable-next-line @next/next/no-img-element -- remote storage image
                ? <img src={avatar} alt="" />
                : initialsOf(rider.full_name)}
            </span>
            <span>
              <strong>{name}</strong>
              {rider.username && <small>@{rider.username}</small>}
            </span>
          </div>
          <Link role="menuitem" href="/profile/" onClick={close}><LayoutDashboard aria-hidden="true" /> Dashboard</Link>
          <Link role="menuitem" href="/profile/#edit" onClick={close}><UserPen aria-hidden="true" /> Edit profile</Link>
          <Link role="menuitem" href="/community/" onClick={close}><Users aria-hidden="true" /> Community</Link>
          <Link role="menuitem" href="/settings/" onClick={close}><Settings aria-hidden="true" /> Settings</Link>
          {isAdmin && <Link role="menuitem" href="/admin/" onClick={close}><ShieldCheck aria-hidden="true" /> Admin: manage rides</Link>}
          <button
            role="menuitem"
            type="button"
            onClick={() => { const next = theme === 'light' ? 'dark' : 'light'; setTheme(next); setThemeState(next); }}
          >
            {theme === 'light' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />} {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>
          <hr />
          <button role="menuitem" type="button" className="user-menu-logout" onClick={logout}><LogOut aria-hidden="true" /> Log out</button>
        </div>
      )}
    </div>
    </div>
  );
}
