import { Plus } from 'lucide-react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';

export const metadata = { title: 'Page not found | PFH' };

export default function NotFound() {
  return (
    <div className="profile-body">
      <PageHeader />
      <main className="profile-main">
        <p className="eyebrow">WRONG TURN</p>
        <h1 className="not-found-title">THIS ROAD<br />DOESN’T GO ANYWHERE.</h1>
        <p className="auth-description">The page you’re looking for doesn’t exist or has moved.</p>
        <Link className="button red" href="/">BACK TO PFH <Plus className="button-icon" aria-hidden="true" /></Link>
      </main>
    </div>
  );
}
