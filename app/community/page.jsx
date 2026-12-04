import PageHeader from '@/components/PageHeader';
import CommunityView from '@/components/CommunityView';

export const metadata = {
  title: 'Community | PFH',
  description: 'Meet the riders of PFH: who they are, what they ride and where they ride from.',
};

export default function CommunityPage() {
  return (
    <div className="profile-body">
      <PageHeader />
      <CommunityView />
    </div>
  );
}
