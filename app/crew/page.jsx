import { Plus } from 'lucide-react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import Calligraphy from '@/components/Calligraphy';
import { INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/pfh';

export const metadata = {
  title: 'Meet the Crew | PFH',
  description: 'Who PFH are, what we ride for and how a PFH ride works. All bikes, all cc, no ego.',
};

const external = { target: '_blank', rel: 'noopener noreferrer' };

const VALUES = [
  { title: 'Every rider belongs.', text: '100cc or 1000cc, first ride or fiftieth. Nobody gets judged for what they ride.' },
  { title: 'We look out for each other.', text: 'No one gets left behind. We regroup, we wait, we make sure everyone gets home.' },
  { title: 'Gear up, every ride.', text: 'Helmet, gloves, jacket. The road doesn’t care how short the trip is, so neither do we.' },
  { title: 'Respect the road.', text: 'Ride the speed of the group, not the ego. Public roads aren’t racetracks.' },
];

const STEPS = [
  { title: 'Join the group', text: 'Rides, meetups and route plans are shared in our WhatsApp community first.' },
  { title: 'Pick a ride', text: 'Night runs, sunrise ghats, chai rides. Choose what fits your bike and your schedule.' },
  { title: 'Show up geared', text: 'Full tank, checked tyres, proper gear. A quick briefing before we roll out.' },
  { title: 'Ride together', text: 'Lead and sweep riders keep the pack together, with regroup stops along the way.' },
];

// Core crew. Add `role`, `bike` or `photo` (a path under /assets) to any entry as they come in.
const CREW = [
  { name: 'Aaditya Naik', bike: 'Vstorm 248cc' },
  { name: 'Saif Shaikh' },
  { name: 'Chinmay' },
  { name: 'Abhishek Yadav' },
  { name: 'Nimish Bandal' },
];

const initials = name => name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();

const PHOTOS = [
  { src: '/assets/gallery/img_7050.webp', focus: '25% center', alt: 'Rider showing the PFH back print in a parking garage full of bikes' },
  { src: '/assets/gallery/img_7076.webp', focus: '38% center', alt: 'Rider in a PFH hoodie standing beside her motorcycle' },
  { src: '/assets/gallery/img_7115.webp', focus: '72% center', alt: 'Rider in a PFH hoodie and racing gloves on a sport bike' },
  { src: '/assets/gallery/img_7089.webp', focus: '55% center', alt: 'Petrol Fukna Hai sleeve prints on two riders' },
  { src: '/assets/gallery/img_7072.webp', focus: '45% center', alt: 'Helmeted rider in a PFH hoodie on a motorcycle' },
];

export default function CrewPage() {
  return (
    <div className="crew-page">
      <a className="skip" href="#main">Skip to content</a>
      {/* Sits over the hero photo, so it keeps the dark look in light mode. */}
      <div className="dark-island"><PageHeader /></div>
      <main id="main">
        <section className="crew-hero">
          <div className="crew-hero-image" role="img" aria-label="Rider in a balaclava and PFH hoodie standing beside a sport bike in a dark parking garage"></div>
          <div className="crew-hero-content">
            <p className="eyebrow">MEET THE CREW</p>
            <h1>WE ARE<br /><span>PFH.</span></h1>
            <p className="crew-lead">
              A crew of riders who’d rather be on the road than talking about it. Different bikes, different cities,
              same itch to burn some petrol.
            </p>
          </div>
        </section>

        <section className="section crew-values" aria-labelledby="crew-values-title">
          <div className="section-top">
            <div>
              <p className="eyebrow">WHAT WE STAND FOR</p>
              <h2 id="crew-values-title">THE PFH<br /><span className="muted">CODE.</span></h2>
            </div>
            <p className="section-intro">Four things every PFH rider signs up for. No forms, no fees, just how we ride.</p>
          </div>
          <ol className="crew-value-grid">
            {VALUES.map((value, i) => (
              <li key={value.title}>
                <span className="crew-num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section crew-core" aria-labelledby="crew-core-title">
          <div className="section-top">
            <div>
              <p className="eyebrow">THE ONES WHO PLAN THE RIDES</p>
              <h2 id="crew-core-title">CORE<br /><span className="muted">CREW.</span></h2>
            </div>
            <p className="section-intro">Routes, meetups and the WhatsApp chaos. If you’ve got a question about a ride, these are your people.</p>
          </div>
          <ul className="crew-core-grid">
            {CREW.map((member, i) => (
              <li key={member.name} className="crew-member">
                <div className="crew-member-photo">
                  {member.photo
                    // eslint-disable-next-line @next/next/no-img-element -- static export, images are pre-sized WebP
                    ? <img src={member.photo} alt={member.name} loading="lazy" decoding="async" />
                    : <span aria-hidden="true">{initials(member.name)}</span>}
                  <em>{String(i + 1).padStart(2, '0')}</em>
                </div>
                <h3>{member.name}</h3>
                <p className="crew-member-role">{member.role || 'Core crew'}</p>
                {member.bike && <p className="crew-member-bike">{member.bike}</p>}
              </li>
            ))}
          </ul>
        </section>

        <section className="section crew-gallery" aria-labelledby="crew-gallery-title">
          <div className="section-top">
            <div>
              <p className="eyebrow">FACES UNDER THE HELMETS</p>
              <h2 id="crew-gallery-title">THE PEOPLE<br /><span className="muted">MAKE THE RIDE.</span></h2>
            </div>
            <p className="section-intro">Late nights in parking lots, early mornings on the ghats. This is what PFH looks like.</p>
          </div>
          <ul className="crew-mosaic">
            {PHOTOS.map(photo => (
              <li key={photo.src}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are pre-sized WebP */}
                <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" style={{ objectPosition: photo.focus }} />
              </li>
            ))}
          </ul>
        </section>

        <section className="section crew-steps" aria-labelledby="crew-steps-title">
          <div className="section-top">
            <div>
              <p className="eyebrow">FIRST RIDE WITH US?</p>
              <h2 id="crew-steps-title">HOW A PFH<br /><span className="muted">RIDE WORKS.</span></h2>
            </div>
          </div>
          <ol className="crew-step-list">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="crew-step-num">{i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="crew-join">
          <Calligraphy className="crew-join-calligraphy" />
          <div className="crew-join-content">
            <p className="eyebrow">YOUR SEAT IS SAVED</p>
            <h2>READY TO<br />RIDE WITH US?</h2>
            <p>Join the WhatsApp community to hear about the next ride, or build your rider profile so the crew knows who’s under the helmet.</p>
            <div className="crew-join-actions">
              <a className="button red" href={WHATSAPP_URL} {...external}>JOIN ON WHATSAPP <Plus className="button-icon" aria-hidden="true" /><span className="visually-hidden"> (opens in a new tab)</span></a>
              <Link className="button outline" href="/signup/">CREATE RIDER PROFILE</Link>
            </div>
            <a className="text-link" href={INSTAGRAM_URL} {...external}>Or follow @petrol.fukna.hai<span className="visually-hidden"> (opens in a new tab)</span></a>
          </div>
        </section>
      </main>
    </div>
  );
}
