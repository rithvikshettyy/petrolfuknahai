import AuthLayout from '@/components/AuthLayout';
import ResetForm from '@/components/ResetForm';

export const metadata = { title: 'Reset password | PFH' };

export default function ResetPage() {
  return (
    <AuthLayout>
      <ResetForm />
    </AuthLayout>
  );
}
