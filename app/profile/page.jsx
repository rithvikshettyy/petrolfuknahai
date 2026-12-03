import PageHeader from '@/components/PageHeader';
import ProfileView from '@/components/ProfileView';

export const metadata = { title: 'Your rider profile | PFH' };

export default function ProfilePage() {
  return (
    <div className="profile-body">
      <PageHeader />
      <ProfileView />
    </div>
  );
}
