'use client';
import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PFH, WHATSAPP_URL } from '@/lib/pfh';

export const rideDate = ride => ride.date || ride.start_date || ride.ride_date;

export function registrationUrl(value) {
  try {
    const candidate = new URL(value);
    if (['https:', 'http:'].includes(candidate.protocol)) return candidate.href;
  } catch { /* Use the official community link when no valid registration URL is provided. */ }
  return null;
}

// Only https storage images (or local previews) are shown as ride thumbnails.
export function thumbnailUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'blob:') return url.href;
  } catch { /* No thumbnail. */ }
  return null;
}

export function upcomingRides(rides, now = new Date()) {
  const today = new Date(now).setHours(0, 0, 0, 0);
  return rides
    .filter(ride => {
      const date = rideDate(ride);
      const status = String(ride.status || '').toLowerCase();
      return !['cancelled', 'canceled', 'completed', 'draft'].includes(status) && (!date || new Date(date).getTime() >= today);
    })
    .sort((a, b) => new Date(rideDate(a) || 0) - new Date(rideDate(b) || 0));
}

export default function Rides() {
  // state: 'loading' | 'ready' | 'unavailable'
  const [state, setState] = useState('loading');
  const [rides, setRides] = useState([]);

  useEffect(() => {
    let active = true;
    PFH.request('/rest/v1/rides?select=*&limit=30')
      .then(data => {
        if (!active) return;
        if (Array.isArray(data)) setRides(upcomingRides(data));
        setState(Array.isArray(data) ? 'ready' : 'loading');
      })
      .catch(() => { if (active) setState('unavailable'); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <div className="rides-bar">
        <h3>Upcoming rides <span id="rideCount">{state === 'ready' ? rides.length : '—'}</span></h3>
        <span className="small-caps">ALL BIKES. ALL RIDERS.</span>
      </div>
      <div id="ridesContainer" aria-live="polite">
        {rides.length ? (
          <div className="ride-list">
            {rides.map((ride, index) => {
              const date = rideDate(ride);
              const registration = registrationUrl(ride.registration_url);
              const thumb = thumbnailUrl(ride.thumbnail_url);
              const vertical = thumb && ride.thumbnail_orientation === 'vertical';
              const cls = 'ride-card' + (thumb ? (vertical ? ' ride-card-poster' : ' ride-card-banner') : '');
              return (
                <article className={cls} key={ride.id ?? index} style={vertical ? { '--ride-thumb': `url(${JSON.stringify(thumb)})` } : undefined}>
                  {thumb && !vertical && (
                    // eslint-disable-next-line @next/next/no-img-element -- remote storage image in a static export
                    <img className="ride-card-thumb" src={thumb} alt="" loading="lazy" />
                  )}
                  <span className="outline-label">
                    {date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'DATE TO BE ANNOUNCED'}
                  </span>
                  <h3>{ride.title || ride.name || 'PFH COMMUNITY RIDE'}</h3>
                  <p>{ride.location || ride.meeting_point || 'Meetup details coming soon'}</p>
                  <p>{ride.description || 'Connect with the PFH community for details.'}</p>
                  <a className="button red" href={registration || WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    {registration ? 'REGISTER FOR THIS RIDE' : 'GET RIDE DETAILS'}
                  </a>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="next-ride">
            <div className="ride-photo"><span className="photo-label">THE WEEKEND IS CALLING.</span></div>
            <div className="ride-empty">
              <span className="outline-label">NEXT RIDE · TO BE ANNOUNCED</span>
              <h3>SOMETHING GOOD<br />IS AROUND THE BEND.</h3>
              <p id="ridesStatus">
                {state === 'unavailable'
                  ? 'Live ride details aren’t available right now. Join the PFH community for the latest announcements, routes and meetup points.'
                  : 'We’re getting the next ride ready. Join the community for route details, meetup points and announcements.'}
              </p>
              <div className="ride-empty-actions">
                <a className="button red" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  GET RIDE UPDATES <Plus className="button-icon" aria-hidden="true" />
                </a>
                <Link className="text-link" href="/login/">Rider login</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
