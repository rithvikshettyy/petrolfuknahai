'use client';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Brand from './Brand';
import UserMenu from './UserMenu';

const LINKS = [
  ['/#home', 'Home'],
  ['/#events', 'Rides'],
  ['/community/', 'Community'],
  ['/crew/', 'Crew'],
];

// Header used on every page except home, with the same mobile menu as the home header.
export default function PageHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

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

  const isCurrent = href => !href.startsWith('/#') && pathname?.replace(/\/?$/, '/') === href;

  return (
    <header className="site-header">
      <Brand />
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
        {LINKS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className={isCurrent(href) ? 'active' : undefined}
            aria-current={isCurrent(href) ? 'page' : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>
      <UserMenu>
        <Link className="header-login" href="/">Back to PFH</Link>
      </UserMenu>
    </header>
  );
}
