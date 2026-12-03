import Link from 'next/link';
import AuthLayout from '@/components/AuthLayout';
import SignupForm from '@/components/SignupForm';

export const metadata = { title: 'Join the community | PFH' };

export default function SignupPage() {
  return (
    <AuthLayout className="signup-layout">
      <p className="eyebrow">THERE’S A PLACE FOR YOU HERE</p>
      <h1>JOIN THE PACK.</h1>
      <p className="auth-description">Tell us a little about yourself and your machine.</p>
      <SignupForm />
      <p className="auth-switch">Already part of PFH?<Link href="/login/">Log in</Link></p>
      <Link className="auth-home" href="/">Back to PFH home</Link>
    </AuthLayout>
  );
}
