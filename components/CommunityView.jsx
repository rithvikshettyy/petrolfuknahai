'use client';
import { ArrowRight, Bike, LogIn, MapPin, Search, UserCheck, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Calligraphy from './Calligraphy';
import { fetchRiders, initialsOf, joinedLabel, riderHref, safeImage } from '@/lib/riders';

const SORTS = {
  newest: { label: 'Newest riders', fn: (a, b) => new Date(b.joined_at) - new Date(a.joined_at) },
  name: { label: 'Name A–Z', fn: (a, b) => (a.full_name || a.username).localeCompare(b.full_name || b.username) },
  cc: { label: 'Biggest engine', fn: (a, b) => (b.bike_cc || 0) - (a.bike_cc || 0) },
  followers: { label: 'Most followed', fn: (a, b) => (Number(b.followers) || 0) - (Number(a.followers) || 0), needsFollows: true },
};

export function RiderAvatar({ rider, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = !failed && safeImage(rider.avatar_url);
  return (
    <span className={'rider-avatar ' + className} aria-hidden="true">
      {src
        // eslint-disable-next-line @next/next/no-img-element -- remote storage image in a static export
        ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
        : initialsOf(rider.full_name || rider.username)}
    </span>
  );
}

function RiderCard({ rider, isMe }) {
  const bike = safeImage(rider.bike_photo_url);
  return (
    <li>
      <Link className="rider-card" href={riderHref(rider.username)}>
        <div className={'rider-card-cover' + (bike ? ' has-photo' : '')} style={bike ? { backgroundImage: `url(${JSON.stringify(bike)})` } : undefined}>
          {!bike && <Calligraphy className="rider-card-mark" />}
          {isMe && <span className="rider-card-you">YOU</span>}
        </div>
        <RiderAvatar rider={rider} className="rider-card-avatar" />
        <div className="rider-card-body">
          <h3>{rider.full_name || rider.username}</h3>
          <p className="rider-card-handle">@{rider.username}</p>
          <ul className="rider-card-facts">
            {rider.bike_name && <li><Bike aria-hidden="true" /> {rider.bike_name}{rider.bike_cc ? ` · ${rider.bike_cc}cc` : ''}</li>}
            {rider.city && <li><MapPin aria-hidden="true" /> {rider.city}</li>}
            {rider.followers !== undefined && (
              <li><Users aria-hidden="true" /> {Number(rider.followers) || 0} {Number(rider.followers) === 1 ? 'follower' : 'followers'} · {Number(rider.following) || 0} following</li>
            )}
          </ul>
          <span className="rider-card-foot">
            <span>Since {joinedLabel(rider.joined_at)}</span>
            <ArrowRight aria-hidden="true" />
          </span>
        </div>
      </Link>
    </li>
  );
}

export default function CommunityView() {
  // state: 'loading' | 'ready' | 'signed_out' | 'error'
  const [state, setState] = useState('loading');
  const [riders, setRiders] = useState([]);
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('newest');
  const [onlyFollowing, setOnlyFollowing] = useState(false);

  useEffect(() => {
    let active = true;
    fetchRiders()
      .then(({ riders, me }) => { if (active) { setRiders(riders); setMe(me); setState('ready'); } })
      .catch(err => { if (active) { setError(err.message); setState(err.code === 'signed_out' ? 'signed_out' : 'error'); } });
    return () => { active = false; };
  }, []);

  const cities = useMemo(() => [...new Set(riders.map(r => (r.city || '').trim()).filter(Boolean))].sort(), [riders]);
  const machines = useMemo(() => new Set(riders.map(r => (r.bike_name || '').trim().toLowerCase()).filter(Boolean)).size, [riders]);

  // followed_by_me is missing until supabase-follows.sql has run.
  const hasFollows = riders.some(r => r.followed_by_me !== undefined);
  const followingCount = useMemo(() => riders.filter(r => r.followed_by_me).length, [riders]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return riders
      .filter(r => !onlyFollowing || r.followed_by_me)
      .filter(r => !city || (r.city || '').trim() === city)
      .filter(r => !q || [r.full_name, r.username, r.bike_name, r.city].some(v => (v || '').toLowerCase().includes(q)))
      .sort(SORTS[sort].fn);
  }, [riders, query, city, sort, onlyFollowing]);

  return (
    <main className="community-page">
      <section className="community-hero">
        <div>
          <p className="eyebrow"><span className="tiny-line"></span> PFH COMMUNITY</p>
          <h1>THE<br /><span>PACK.</span></h1>
          <p className="community-hero-copy">Every rider who signed up with PFH. Find people from your city, see what they ride, and say hi at the next meetup.</p>
        </div>
        {state === 'ready' && (
          <dl className="community-stats">
            <div><dt>Riders</dt><dd>{riders.length}</dd></div>
            <div><dt>Cities</dt><dd>{cities.length}</dd></div>
            <div><dt>Machines</dt><dd>{machines}</dd></div>
          </dl>
        )}
      </section>

      {state === 'loading' && <p className="community-note">Loading the pack…</p>}

      {state === 'signed_out' && (
        <section className="community-gate">
          <Users aria-hidden="true" />
          <h2>Riders only.</h2>
          <p>Rider profiles are visible to PFH members. Log in or create your profile to meet the pack.</p>
          <div className="community-gate-actions">
            <Link className="button red" href="/login/">LOG IN <LogIn className="button-icon" aria-hidden="true" /></Link>
            <Link className="button outline" href="/signup/">JOIN PFH <UserPlus className="button-icon" aria-hidden="true" /></Link>
          </div>
        </section>
      )}

      {state === 'error' && <p className="community-note error" role="alert">{error}</p>}

      {state === 'ready' && (
        <>
          {hasFollows && (
            <div className="community-tabs" role="group" aria-label="Show riders">
              <button type="button" aria-pressed={!onlyFollowing} onClick={() => setOnlyFollowing(false)}>
                All riders <span>{riders.length}</span>
              </button>
              <button type="button" aria-pressed={onlyFollowing} onClick={() => setOnlyFollowing(true)}>
                <UserCheck aria-hidden="true" /> Following <span>{followingCount}</span>
              </button>
            </div>
          )}
          <div className="community-toolbar">
            <label className="community-search">
              <Search aria-hidden="true" />
              <span className="visually-hidden">Search riders</span>
              <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, username, bike or city" />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X aria-hidden="true" /></button>}
            </label>
            <label className="community-select">
              <span className="visually-hidden">City</span>
              <select value={city} onChange={e => setCity(e.target.value)}>
                <option value="">All cities</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="community-select">
              <span className="visually-hidden">Sort by</span>
              <select value={sort} onChange={e => setSort(e.target.value)}>
                {Object.entries(SORTS).filter(([, opt]) => hasFollows || !opt.needsFollows).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </div>
          <p className="community-count" aria-live="polite">
            {onlyFollowing
              ? `${shown.length} of ${followingCount} riders you follow`
              : shown.length === riders.length ? `${riders.length} riders` : `${shown.length} of ${riders.length} riders`}
          </p>
          {shown.length ? (
            <ul className="rider-grid">
              {shown.map(rider => <RiderCard key={rider.id} rider={rider} isMe={rider.id === me} />)}
            </ul>
          ) : onlyFollowing && !followingCount ? (
            <div className="community-empty">
              <h2>You’re not following anyone yet.</h2>
              <p>Open a rider’s profile and hit Follow to keep them here.</p>
              <button type="button" className="text-link" onClick={() => setOnlyFollowing(false)}>Browse all riders</button>
            </div>
          ) : (
            <div className="community-empty">
              <h2>No riders match that.</h2>
              <p>Try a different name, bike or city.</p>
              <button type="button" className="text-link" onClick={() => { setQuery(''); setCity(''); }}>Clear filters</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
