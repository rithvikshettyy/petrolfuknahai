import Link from 'next/link';
import LegalPage from '@/components/LegalPage';
import { INSTAGRAM_URL } from '@/lib/pfh';

export const metadata = { title: 'Terms of Use | PFH', description: 'The terms for using the PFH website, rider accounts and community rides.' };

export default function TermsPage() {
  return (
    <LegalPage eyebrow="THE RULES OF THE ROAD" title="TERMS OF USE." updated="4 December 2026">
      <p>
        These terms apply when you use the PFH (Petrol Fukna Hai) website, create a rider account or join a ride
        announced by PFH. By using the website you agree to them. If you don’t agree, please don’t use the website.
      </p>

      <h2>1. About PFH</h2>
      <p>
        PFH is a community of motorcycle riders. The website lets you find upcoming rides, join the community,
        create a rider profile and generate captions for your ride posts.
      </p>

      <h2>2. Your rider account</h2>
      <ul>
        <li>Give accurate details when you sign up and keep them up to date.</li>
        <li>Keep your password private. You are responsible for activity on your account.</li>
        <li>One account per person. Don’t create an account for, or pretend to be, someone else.</li>
        <li>If you are under 18, you need a parent or guardian’s permission to create an account or join a ride.</li>
      </ul>

      <h2>3. Rides and safety</h2>
      <p>
        Joining a ride is voluntary, and you ride at your own risk. PFH brings riders together; it is not a
        professional tour operator and does not provide insurance, vehicles or riding instruction.
      </p>
      <ul>
        <li>Hold a valid licence, registration and insurance for the motorcycle you ride, and follow traffic laws.</li>
        <li>Wear a helmet and proper riding gear, and keep your motorcycle roadworthy.</li>
        <li>Follow the instructions of the ride lead and look out for the riders around you.</li>
        <li>Ride leads may refuse or end anyone’s participation for safety reasons.</li>
      </ul>

      <h2>4. Your content</h2>
      <p>
        You keep ownership of the bio and profile photo you add. You allow PFH to store and display them on the
        website so your profile works. Only upload content you have the right to share, and nothing unlawful,
        offensive or that shows other people without their consent.
      </p>

      <h2>5. Acceptable use</h2>
      <p>
        Don’t misuse the website: no harassment, spam, impersonation, attempts to access other people’s accounts,
        or anything that interferes with the website or the services it relies on.
      </p>

      <h2>6. Other services</h2>
      <p>
        The website links to Instagram and WhatsApp. Those services are run by other companies under their own
        terms and privacy policies, and PFH is not responsible for them.
      </p>

      <h2>7. Ending your account</h2>
      <p>
        You can ask us to delete your account at any time. We may suspend or remove accounts that break these terms.
      </p>

      <h2>8. Disclaimer</h2>
      <p>
        The website is provided “as is”. Ride details can change at short notice. To the extent the law allows,
        PFH is not liable for losses arising from your use of the website or from taking part in rides.
      </p>

      <h2>9. Changes and contact</h2>
      <p>
        We may update these terms; the date at the top shows the latest version. Questions? Message us on{' '}
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram @petrol.fukna.hai</a>.
        See also our <Link href="/privacy/">Privacy Policy</Link>.
      </p>
    </LegalPage>
  );
}
