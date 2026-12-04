'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Brand from './Brand';
import { PFH } from '@/lib/pfh';

const SECTIONS = [
  ['home', 'Home'],
  ['events', 'Rides'],
  ['community', 'Community'],
];

export default function HomeHeader() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('home');
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => { setLoggedIn(Boolean(PFH.session()?.access_token)); }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = event => {
      if (event.key === 'Escape') {
        setOpen(false);
        document.querySelector('.menu-toggle')?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => { if (entry.isIntersecting) setActive(entry.target.id); }),
      { rootMargin: '-20% 0px -50% 0px' },
    );
    document.querySelectorAll('main>section[id]').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="site-header">
      <Brand label="PFH Home" />
      <button
        className="menu-toggle"
        aria-label={open ? 'Close navigation' : 'Open navigation'}
        aria-expanded={open}
        aria-controls="navigation"
        onClick={() => setOpen(value => !value)}
      >
        <span></span><span></span>
      </button>
      <nav id="navigation" aria-label="Main navigation" className={open ? 'open' : undefined}>
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={'#' + id} className={active === id ? 'active' : undefined} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <Link href="/crew/" onClick={() => setOpen(false)}>Crew</Link>
      </nav>
      <Link className="header-login" href={loggedIn ? '/profile/' : '/login/'}>
        {loggedIn ? 'My profile ' : 'Rider login '}
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 21v-3a7 7 0 0 1 14 0v3" />
        </svg>
      </Link>
    </header>
  );
}
