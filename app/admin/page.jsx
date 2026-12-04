import PageHeader from '@/components/PageHeader';
import AdminView from '@/components/AdminView';

export const metadata = { title: 'Admin | PFH', robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <div className="profile-body">
      <PageHeader />
      <AdminView />
    </div>
  );
}
