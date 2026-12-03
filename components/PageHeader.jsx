import Link from 'next/link';
import Brand from './Brand';

// Header used on the login, signup, reset and profile pages.
export default function PageHeader() {
  return (
    <header className="site-header">
      <Brand />
      <nav aria-label="Main navigation">
        <Link href="/#home">Home</Link>
        <Link href="/#events">Rides</Link>
        <Link href="/#community">Community</Link>
        <Link href="/crew/">Crew</Link>
      </nav>
      <Link className="header-login" href="/">Back to PFH</Link>
    </header>
  );
}
