import { Plus, Asterisk, ShieldCheck, Camera } from 'lucide-react';
import Link from 'next/link';
import { preload } from 'react-dom';
import HomeHeader from '@/components/HomeHeader';
import Rides from '@/components/Rides';
import CaptionTool from '@/components/CaptionTool';
import Calligraphy from '@/components/Calligraphy';
import { INSTAGRAM_URL, WHATSAPP_URL } from '@/lib/pfh';

const external = { target: '_blank', rel: 'noopener noreferrer' };
// PFH shoot photos (public/assets/gallery). `focus` keeps the subject in frame when cropped to a square.
const GALLERY = [
  { src: '/assets/gallery/img_7115.webp', focus: '72% center', alt: 'Rider in a PFH hoodie and racing gloves on a sport bike' },
  { src: '/assets/gallery/img_6995.webp', focus: 'center 60%', alt: 'Back print of a PFH hoodie on a helmeted rider' },
  { src: '/assets/gallery/img_7076.webp', focus: '38% center', alt: 'Rider in a PFH hoodie standing beside her motorcycle' },
  { src: '/assets/gallery/img_7089.webp', focus: '55% center', alt: 'Petrol Fukna Hai sleeve prints on two riders' },
  { src: '/assets/gallery/img_7107.webp', focus: '45% center', alt: 'PFH hoodie beside a sport bike with its lights on' },
  { src: '/assets/gallery/img_7015.webp', focus: 'center 45%', alt: 'Rider in a balaclava and PFH hoodie' },
  { src: '/assets/gallery/img_7072.webp', focus: '45% center', alt: 'Helmeted rider in a PFH hoodie on a motorcycle' },
  { src: '/assets/gallery/img_7050.webp', focus: '25% center', alt: 'Rider showing the PFH back print in a parking garage full of bikes' },
];
const TICKER = ['OPEN ROADS', 'GOOD PEOPLE', 'TWO WHEELS', 'ONE COMMUNITY', 'PFH'];

function TickerItems() {
  return TICKER.map(item => [<span key={item}>{item}</span>, <Asterisk key={item + '-mark'} className="ticker-mark" aria-hidden="true" />]);
}

export default function Home() {
  // Hero photo is the largest paint: start fetching it with the HTML, sized per breakpoint.
  preload('/assets/hero.webp', { as: 'image', fetchPriority: 'high', media: '(min-width: 701px)' });
  preload('/assets/hero-1200.webp', { as: 'image', fetchPriority: 'high', media: '(max-width: 700px)' });
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {/* Sits over the hero photo, so it keeps the dark look in light mode. */}
      <div className="dark-island"><HomeHeader /></div>
      <main id="main">
        <section id="home" className="hero">
          <div className="hero-image" role="img" aria-label="Two PFH riders in crew hoodies standing with their bikes in a parking garage at night"></div>
          <div className="hero-grain"></div>
          <div className="hero-content">
            <h1 className="hero-title">
              <Calligraphy className="hero-logo" label="Petrol Fukna Hai" />
            </h1>
            <p className="hero-gloss">
              <span className="hero-gloss-word">pe·trol fuk·na hai</span>
              <span className="hero-gloss-type">Hinglish</span>
              <span className="hero-gloss-meaning">“the petrol’s gotta burn.”</span>
            </p>
            <div className="hero-actions">
              <a className="button red" href="#events">FIND THE NEXT RIDE <Plus className="button-icon" aria-hidden="true" /></a>
              <Link className="button outline" href="/crew/">MEET THE CREW</Link>
            </div>
          </div>
          <div className="hero-side">EST. FOR THE LOVE OF RIDING</div>
          <div className="hero-bottom">
            <span>ALL BIKES. ALL CC. NO EGO.</span>
            <a href="#events">SCROLL TO EXPLORE <span className="scroll-line"></span></a>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            <TickerItems />
            {/* Second copy lets the mobile marquee loop seamlessly. */}
            <span className="ticker-copy"><TickerItems /></span>
          </div>
        </div>

        <section id="events" className="section rides-section">
          <div className="section-top">
            <div>
              <p className="eyebrow">YOUR NEXT CHAPTER</p>
              <h2>OUT OF THE CITY.<br /><span className="muted">INTO THE RIDE.</span></h2>
            </div>
            <p className="section-intro">Early starts. Unfamiliar turns. A chai stop that turns into a story. Find your next ride with PFH.</p>
          </div>
          <Rides />
          <div className="ride-note">
            <span>THE PFH WAY</span>
            <p>Helmet on. Gear up. Respect the road. Look out for each other.</p>
            <ShieldCheck className="helmet-icon" aria-hidden="true" />
          </div>
        </section>

        <section id="community" className="community-section">
          <div className="community-image">
            <div className="photo-overlay-label"><span className="tiny-line"></span> COME FOR THE RIDE.<br />STAY FOR THE PEOPLE.</div>
          </div>
          <div className="community-copy">
            <p className="eyebrow">THIS IS PFH</p>
            <h2>MORE THAN<br />JUST <em>BIKES.</em></h2>
            <p>You don’t need the biggest machine. Just a love for riding and a little curiosity about what’s around the next corner.</p>
            <p>Meet fellow riders, share your machine and find your place in a community that feels like your kind of people.</p>
            <div className="community-values">
              <div><span>01</span><h3>Every rider belongs.</h3><p>Different machines. A shared love for the road.</p></div>
              <div><span>02</span><h3>We look out for each other.</h3><p>Respect, responsible riding and good company.</p></div>
            </div>
            <a className="button red" href={WHATSAPP_URL} {...external}>JOIN PFH COMMUNITY <Plus className="button-icon" aria-hidden="true" /></a>
            <p className="external-note">Join our community on WhatsApp</p>
            <Link className="text-link community-meet" href="/community/">Meet the riders on PFH</Link>
          </div>
        </section>

        <section className="rider-banner">
          <Calligraphy className="banner-calligraphy" />
          <div>
            <p className="eyebrow">YOUR BIKE. YOUR STORY.</p>
            <h2>PUT A FACE<br />TO THE <span>HELMET.</span></h2>
          </div>
          <div>
            <p>Build your rider profile. Tell us about your machine, your city and what keeps you riding.</p>
            <Link className="button light-button" href="/signup/">CREATE YOUR RIDER PROFILE <Plus className="button-icon" aria-hidden="true" /></Link>
            <span className="banner-note">ALREADY PART OF PFH? <Link href="/login/">LOG IN</Link></span>
          </div>
        </section>

        <section id="instagram" className="section instagram-section">
          <div className="section-top">
            <div>
              <p className="eyebrow">OFF THE BIKE. ON THE FEED.</p>
              <h2>THE RIDE<br /><span className="muted">DOESN’T END HERE.</span></h2>
            </div>
            <div>
              <p className="section-intro">The roads, the machines, the moments in between. Follow the PFH story.</p>
              <a className="text-link instagram-handle" href={INSTAGRAM_URL} {...external}><Camera aria-hidden="true" />@petrol.fukna.hai</a>
            </div>
          </div>
          <ul className="photo-grid" aria-label="PFH ride photos">
            {GALLERY.map(photo => (
              <li key={photo.src} className="feed-photo">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, images are pre-sized WebP */}
                <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" style={{ objectPosition: photo.focus }} />
              </li>
            ))}
          </ul>
          <div className="instagram-bottom">
            <p>Real riders. Real machines. <span>More rides, drops and meetups on our Instagram.</span></p>
            <a className="button outline" href={INSTAGRAM_URL} {...external}>FOLLOW PFH ON INSTAGRAM <Camera className="button-icon" aria-hidden="true" /></a>
          </div>
          <CaptionTool />
        </section>
      </main>
    </>
  );
}
