import Link from 'next/link';
import AuthLayout from '@/components/AuthLayout';
import LoginForm from '@/components/LoginForm';

export const metadata = { title: 'Rider login | PFH' };

export default function LoginPage() {
  return (
    <AuthLayout>
      <p className="eyebrow">GOOD TO HAVE YOU BACK</p>
      <h1>READY TO RIDE?</h1>
      <p className="auth-description">Log in to your PFH rider account.<br />Your next chapter starts here.</p>
      <LoginForm />
      <p className="auth-switch">New to the community?<Link href="/signup/">Create your account</Link></p>
      <Link className="auth-home" href="/">Back to PFH home</Link>
    </AuthLayout>
  );
}
