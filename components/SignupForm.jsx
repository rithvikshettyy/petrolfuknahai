'use client';
import { KeyRound, LogIn, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CityInput from './CityInput';
import { normalizeCity } from '@/lib/cities';
import { isUsernameAvailable, looksLikeTaken, TAKEN_MESSAGE } from '@/lib/usernames';
import DatePicker from './DatePicker';
import FormMessage from './FormMessage';
import PasswordInput from './PasswordInput';
import { PFH } from '@/lib/pfh';
import { useAuthCallback } from '@/lib/useAuthCallback';
import { useSubmit } from '@/lib/useSubmit';

const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function SignupForm() {
  const router = useRouter();
  const callback = useAuthCallback();
  const { pending, message, setMessage, run } = useSubmit();
  const [maxDob, setMaxDob] = useState(undefined);
  const [sentTo, setSentTo] = useState('');

  function toReset() {
    try { sessionStorage.setItem('pfh.reset.email', sentTo); } catch {}
  }

  useEffect(() => { setMaxDob(localDate()); }, []);
  useEffect(() => { if (callback.error) setMessage({ text: callback.error, type: 'error' }); }, [callback.error, setMessage]);

  function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    run('CREATING YOUR ACCOUNT…', async () => {
      const metadata = Object.fromEntries(['full_name', 'date_of_birth', 'username', 'bike_name', 'city'].map(key => [key, String(values.get(key)).trim()]));
      metadata.city = normalizeCity(metadata.city);
      metadata.bike_cc = Number(values.get('bike_cc'));
      if (!metadata.date_of_birth) throw new Error('Please pick your date of birth.');
      if (Object.values(metadata).some(value => value === '') || !Number.isInteger(metadata.bike_cc) || metadata.bike_cc < 1 || metadata.bike_cc > 10000) {
        throw new Error('Please complete your rider details and enter a valid engine capacity.');
      }
      if (metadata.date_of_birth > localDate()) throw new Error('Please enter a date of birth in the past.');
      if (!(await isUsernameAvailable(metadata.username))) throw new Error(TAKEN_MESSAGE);
      let result;
      try {
        result = await PFH.signup(String(values.get('email')).trim(), String(values.get('password')), metadata);
      } catch (error) {
        // The database refuses duplicate usernames (supabase-usernames.sql), e.g. if two riders race for one.
        throw looksLikeTaken(error) ? new Error(TAKEN_MESSAGE) : error;
      }
      if (result?.access_token) {
        setMessage({ text: 'Welcome to PFH! Opening your profile…', type: 'success' });
        router.push('/profile/');
      } else {
        setMessage({ text: 'Check your email for the next step. If this address already has an account, log in or reset your password.', type: 'success' });
        form.elements.password.value = '';
        setSentTo(String(values.get('email')).trim());
      }
    });
  }

  return (
    <form id="signupForm" onSubmit={onSubmit}>
      <div className="auth-form-grid">
        <label className="wide">Full name<input name="full_name" autoComplete="name" placeholder="Your full name" required maxLength={100} /></label>
        <DatePicker name="date_of_birth" label="Date of birth" max={maxDob} startYearsAgo={20} placeholder="Pick your birthday" />
        <label>Username<input name="username" autoComplete="username" placeholder="Your rider name" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" title="Use 3–30 letters, numbers or underscores" /></label>
        <label className="wide">Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <div className="wide">
          <label htmlFor="password">Password</label>
          <PasswordInput autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required />
        </div>
        <label>Bike name<input name="bike_name" placeholder="e.g. Yamaha R15" required maxLength={100} /></label>
        <label>Engine capacity (CC)<input name="bike_cc" type="number" min="1" max="10000" step="1" placeholder="e.g. 155" required /></label>
        <CityInput className="wide" name="city" placeholder="Where do you ride from?" />
      </div>
      <button className="button red" type="submit" disabled={Boolean(pending)}>
        {pending || <>CREATE ACCOUNT <Plus className="button-icon" aria-hidden="true" /></>}
      </button>
      <p className="required-note">You may need to confirm your email before logging in.</p>
      <FormMessage id="authMessage" message={message} />
      {sentTo && (
        <div className="signup-next">
          <Link className="button outline" href="/reset/" onClick={toReset}>
            RESET PASSWORD <KeyRound className="button-icon" aria-hidden="true" />
          </Link>
          <Link className="button outline" href="/login/">
            LOG IN <LogIn className="button-icon" aria-hidden="true" />
          </Link>
        </div>
      )}
    </form>
  );
}
