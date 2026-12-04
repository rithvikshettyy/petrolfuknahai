import PageHeader from '@/components/PageHeader';
import RiderView from '@/components/RiderView';

export const metadata = { title: 'Rider | PFH', robots: { index: false, follow: false } };

export default function RiderPage() {
  return (
    <div className="profile-body">
      <PageHeader />
      <RiderView />
    </div>
  );
}
