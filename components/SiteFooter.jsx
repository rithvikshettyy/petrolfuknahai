import { ArrowUp } from 'lucide-react';
import Link from 'next/link';
import Calligraphy from './Calligraphy';
import Year from './Year';
import { INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/pfh';

const external = { target: '_blank', rel: 'noopener noreferrer' };

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { href: '/#events', label: 'Upcoming rides' },
      { href: '/#community', label: 'The community' },
      { href: '/crew/', label: 'Meet the crew' },
      { href: '/#instagram', label: 'Ride photos' },
    ],
  },
  {
    title: 'Riders',
    links: [
      { href: '/login/', label: 'Rider login' },
      { href: '/signup/', label: 'Create your profile' },
      { href: '/reset/', label: 'Reset password' },
    ],
  },
  {
    title: 'Connect',
    links: [
      { href: INSTAGRAM_URL, label: 'Instagram', external: true },
      { href: WHATSAPP_URL, label: 'WhatsApp community', external: true },
    ],
  },
];

// Shared footer, rendered once by the root layout on every page.
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Calligraphy className="footer-calligraphy" label="Petrol Fukna Hai" />
          <p className="footer-note">A community for riders. Different bikes, same passion. Ride safe, ride together.</p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          {COLUMNS.map(column => (
            <div key={column.title}>
              <h2>{column.title}</h2>
              <ul>
                {column.links.map(link => (
                  <li key={link.label}>
                    {link.external
                      ? <a href={link.href} {...external}>{link.label}<span className="visually-hidden"> (opens in a new tab)</span></a>
                      : <Link href={link.href}>{link.label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="footer-copy">
          <span>© <Year /> PFH · Petrol Fukna Hai. All roads reserved.</span>
          <p className="footer-credit">
            Built by <a href="https://instagram.com/rithv1k7" {...external}>@rithv1k7<span className="visually-hidden"> (opens in a new tab)</span></a>
          </p>
        </div>
        <nav className="footer-legal" aria-label="Legal">
          <Link href="/terms/">Terms of Use</Link>
          <Link href="/privacy/">Privacy Policy</Link>
        </nav>
        <a href="#" className="footer-top-link">Back to top <ArrowUp aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
