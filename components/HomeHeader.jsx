'use client';
import { Menu, User, X } from 'lucide-react';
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
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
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
        <User aria-hidden="true" />
      </Link>
    </header>
  );
}
