import PageHeader from '@/components/PageHeader';
import SettingsView from '@/components/SettingsView';

export const metadata = {
  title: 'Settings | PFH',
  robots: { index: false },
};

export default function SettingsPage() {
  return (
    <div className="profile-body">
      <PageHeader />
      <SettingsView />
    </div>
  );
}
