import { ArrowRight, CalendarDays, Gauge, House, Users } from 'lucide-react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import MissingPath from '@/components/MissingPath';

export const metadata = { title: 'Page not found | PFH' };

const DETOURS = [
  { href: '/', label: 'Home', note: 'Start again from the top', Icon: House },
  { href: '/#events', label: 'Upcoming rides', note: 'See where the pack rides next', Icon: CalendarDays },
  { href: '/community/', label: 'The community', note: 'Find riders from your city', Icon: Users },
  { href: '/profile/', label: 'Your dashboard', note: 'Your rider pass and garage', Icon: Gauge },
];

export default function NotFound() {
  return (
    <div className="profile-body">
      <PageHeader />
      <main className="nf">
        <span className="nf-ghost" aria-hidden="true">404</span>
        <div className="nf-copy">
          <p className="eyebrow">WRONG TURN · ERROR 404</p>
          <h1 className="nf-title">THIS ROAD<br />DOESN’T GO<br /><em>ANYWHERE.</em></h1>
          <p className="nf-lead">The page you’re looking for doesn’t exist or has moved. Happens to the best riders. Pick a detour and keep rolling.</p>
          <MissingPath />
        </div>

        <nav className="nf-detours" aria-label="Detours">
          <p className="nf-detours-title">DETOURS</p>
          <ol>
            {DETOURS.map(({ href, label, note, Icon }, i) => (
              <li key={href}>
                <Link href={href}>
                  <span className="nf-exit">EXIT {String(i + 1).padStart(2, '0')}</span>
                  <Icon className="nf-icon" aria-hidden="true" />
                  <span className="nf-label"><strong>{label}</strong><small>{note}</small></span>
                  <ArrowRight className="nf-arrow" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </main>

      {/* A stretch of road that ends at a barrier. Stays dark in both themes. */}
      <div className="nf-road dark-island" aria-hidden="true">
        <span className="nf-road-line" />
        <span className="nf-barrier"><span>DEAD END</span></span>
      </div>
    </div>
  );
}
