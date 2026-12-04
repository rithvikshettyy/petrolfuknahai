'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FormMessage from './FormMessage';
import PasswordInput from './PasswordInput';
import { PFH } from '@/lib/pfh';
import { useAuthCallback } from '@/lib/useAuthCallback';
import { useSubmit } from '@/lib/useSubmit';

export default function ResetForm() {
  const router = useRouter();
  const callback = useAuthCallback({ isResetPage: true });
  const { pending, message, setMessage, run } = useSubmit();
  // 'request': ask for a reset email. 'update': signed in from a recovery link, choose a new password.
  const [mode, setMode] = useState('request');
  const [email, setEmail] = useState('');

  // Signup hands the address over in sessionStorage so it never lands in the URL.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('pfh.reset.email');
      if (saved) { setEmail(saved); sessionStorage.removeItem('pfh.reset.email'); }
    } catch {}
  }, []);

  useEffect(() => {
    if (!callback.ready) return;
    if (callback.error) { setMessage({ text: callback.error, type: 'error' }); return; }
    const params = new URLSearchParams(location.search);
    // Signed-in riders coming from the account menu can set a new password directly.
    if (params.get('change') === '1' && PFH.session()?.access_token) { setMode('update'); return; }
    const recovery = callback.type === 'recovery' || params.get('recovery') === '1';
    if (!recovery) return;
    if (PFH.session()) setMode('update');
    else setMessage({ text: 'This reset session has expired. Please request a new link.', type: 'error' });
  }, [callback, setMessage]);

  function onSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    run('PLEASE WAIT…', async () => {
      if (mode === 'update' && PFH.session()) {
        const token = await PFH.accessToken();
        await PFH.request('/auth/v1/user', { method: 'PUT', token, body: { password: String(values.get('password')) } });
        setMessage({ text: 'Password updated. Your account is ready.', type: 'success' });
        router.push('/profile/');
      } else {
        await PFH.recover(String(values.get('email')).trim());
        setMessage({ text: 'If this email has a PFH account, a reset link will arrive shortly. Please check your inbox and spam folder.', type: 'success' });
      }
    });
  }

  const updating = mode === 'update';
  return (
    <>
      <p className="eyebrow">LET’S GET YOU BACK ON THE ROAD</p>
      <h1 id="resetTitle">{updating ? 'A FRESH START.' : 'FORGOT PASSWORD?'}</h1>
      <p className="auth-description" id="resetDescription">
        {updating ? 'Choose a new password for your PFH account.' : 'Enter your account email and we’ll send a password reset link.'}
      </p>
      <form id="resetForm" onSubmit={onSubmit}>
        <label id="resetEmailLabel" hidden={updating}>
          Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required disabled={updating} value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <div id="resetPasswordField" hidden={!updating}>
          <label htmlFor="password">New password</label>
          <PasswordInput autoComplete="new-password" minLength={8} placeholder="Your password" required disabled={!updating} />
        </div>
        <button className="button red" type="submit" id="resetSubmit" disabled={Boolean(pending)}>
          {pending || (updating ? 'UPDATE PASSWORD' : 'SEND RESET LINK')}
        </button>
        <FormMessage id="authMessage" message={message} />
      </form>
      <p className="auth-switch">Remember your password?<Link href="/login/">Log in</Link></p>
    </>
  );
}
