import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { INSTAGRAM_URL } from '@/lib/pfh';

export const metadata = { title: 'Privacy Policy | PFH', description: 'What personal information PFH collects, why, and the choices you have.' };

export default function PrivacyPage() {
  return (
    <LegalPage eyebrow="YOUR DATA, YOUR RIDE" title="PRIVACY POLICY." updated="4 December 2026">
      <p>
        This policy explains what personal information the PFH (Petrol Fukna Hai) website collects, how it is used
        and the choices you have.
      </p>

      <h2>1. What we collect</h2>
      <p>When you create a rider account we collect:</p>
      <ul>
        <li>your full name, date of birth, username, email address and city;</li>
        <li>your bike name and engine capacity;</li>
        <li>your password, which is stored securely by our account provider and never visible to PFH;</li>
        <li>anything you add later: your rider bio and profile photo.</li>
      </ul>
      <p>
        The caption generator works entirely in your browser. What you type into it is not sent to us.
      </p>

      <h2>2. How we use it</h2>
      <ul>
        <li>to create and secure your account and let you log in;</li>
        <li>to show your rider profile;</li>
        <li>to send account emails, such as email confirmation and password reset links.</li>
      </ul>
      <p>We do not sell your information or use it for advertising.</p>

      <h2>3. Where it is stored</h2>
      <p>
        Accounts, profiles and photos are stored with <strong>Supabase</strong>, the service provider that runs
        our login and database. <strong>Profile photos are publicly accessible</strong>: anyone with a photo’s web
        address can view it, so only upload a photo you are happy to share.
      </p>

      <h2>4. Cookies and browser storage</h2>
      <p>
        We do not use advertising or analytics cookies. When you log in, your login session is saved in your
        browser’s local storage so you stay signed in. Logging out removes it.
      </p>

      <h2>5. Other services</h2>
      <p>
        All photos and fonts are served from this website itself; your browser does not contact other companies just
        to load a page. Links to Instagram and WhatsApp take you to those services, which handle your data under
        their own privacy policies.
      </p>

      <h2>6. How long we keep it</h2>
      <p>
        We keep your account information while your account is active. If you ask us to delete your account,
        we delete your profile information, except where we must keep something to meet a legal obligation.
      </p>

      <h2>7. Your choices</h2>
      <p>
        You can see your details on your <Link href="/profile/">rider profile</Link> and update your bio and photo
        there. To correct other details, get a copy of your information or delete your account, contact us.
      </p>

      <h2>8. Children</h2>
      <p>
        If you are under 18, please get a parent or guardian’s permission before creating an account.
      </p>

      <h2>9. Changes and contact</h2>
      <p>
        We may update this policy; the date at the top shows the latest version. For any privacy question or
        request, message us on{' '}
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram @petrol.fukna.hai</a>.
        See also our <Link href="/terms/">Terms of Use</Link>.
      </p>
    </LegalPage>
  );
}
