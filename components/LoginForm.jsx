'use client';
import { Plus } from 'lucide-react';
import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FormMessage from './FormMessage';
import PasswordInput from './PasswordInput';
import { PFH } from '@/lib/pfh';
import { useAuthCallback } from '@/lib/useAuthCallback';
import { useSubmit } from '@/lib/useSubmit';

export default function LoginForm() {
  const router = useRouter();
  const callback = useAuthCallback();
  const { pending, message, setMessage, run } = useSubmit();

  useEffect(() => { if (callback.error) setMessage({ text: callback.error, type: 'error' }); }, [callback.error, setMessage]);

  function onSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    run('LOGGING IN…', async () => {
      await PFH.login(String(values.get('email')).trim(), String(values.get('password')));
      setMessage({ text: 'You’re logged in. Opening your rider profile…', type: 'success' });
      router.push('/profile/');
    });
  }

  return (
    <form id="loginForm" onSubmit={onSubmit}>
      <label htmlFor="email">Email address<input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
      <div className="field">
        <div className="field-head">
          <label htmlFor="password">Password</label>
          <Link className="text-link" href="/reset/">Forgot password?</Link>
        </div>
        <PasswordInput autoComplete="current-password" placeholder="Your password" required />
      </div>
      <button className="button red" type="submit" disabled={Boolean(pending)}>
        {pending || <>LOGIN <Plus className="button-icon" aria-hidden="true" /></>}
      </button>
      <FormMessage id="authMessage" message={message} />
    </form>
  );
}
