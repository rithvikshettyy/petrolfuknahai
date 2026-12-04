'use client';
import { ArrowLeft, LoaderCircle, LogIn, UserCheck, UserPen, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Calligraphy from './Calligraphy';
import FollowersDialog from './FollowersDialog';
import { RiderAvatar } from './CommunityView';
import { fetchRiders, joinedLabel, safeImage, setFollow } from '@/lib/riders';

// Public (members-only) rider profile: /rider/?u=<username>
export default function RiderView() {
  // state: 'loading' | 'ready' | 'missing' | 'signed_out' | 'error'
  const [state, setState] = useState('loading');
  const [rider, setRider] = useState(null);
  const [isMe, setIsMe] = useState(false);
  const [error, setError] = useState('');
  const [follow, setFollowState] = useState({ on: false, count: 0, busy: false, error: '' });
  const [listTab, setListTab] = useState(null); // 'followers' | 'following' while the popup is open
  const closeList = useCallback(() => setListTab(null), []);

  useEffect(() => {
    let active = true;
    const username = (new URLSearchParams(window.location.search).get('u') || '').trim();
    if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) { setState('missing'); return; }
    fetchRiders(username)
      .then(({ riders, me }) => {
        if (!active) return;
        const found = riders[0];
        if (!found) { setState('missing'); return; }
        setRider(found);
        setIsMe(found.id === me);
        setFollowState({ on: !!found.followed_by_me, count: Number(found.followers) || 0, busy: false, error: '' });
        setState('ready');
      })
      .catch(err => { if (active) { setError(err.message); setState(err.code === 'signed_out' ? 'signed_out' : 'error'); } });
    return () => { active = false; };
  }, []);

  async function toggleFollow() {
    if (follow.busy) return;
    const next = !follow.on;
    // Optimistic: flip straight away, roll back if the server refuses.
    setFollowState(f => ({ on: next, count: Math.max(0, f.count + (next ? 1 : -1)), busy: true, error: '' }));
    try {
      await setFollow(rider.id, next);
      setFollowState(f => ({ ...f, busy: false }));
    } catch (err) {
      setFollowState(f => ({ on: !next, count: Math.max(0, f.count + (next ? -1 : 1)), busy: false, error: err.message }));
    }
  }

  const back = <Link className="rider-back" href="/community/"><ArrowLeft aria-hidden="true" /> All riders</Link>;

  if (state !== 'ready') {
    return (
      <main className="community-page rider-page">
        {back}
        {state === 'loading' && <p className="community-note">Loading rider…</p>}
        {state === 'missing' && (
          <div className="community-empty">
            <h2>Rider not found.</h2>
            <p>This rider doesn’t exist, or has chosen not to appear in the community.</p>
          </div>
        )}
        {state === 'signed_out' && (
          <section className="community-gate">
            <h2>Riders only.</h2>
            <p>Log in to see rider profiles.</p>
            <div className="community-gate-actions">
              <Link className="button red" href="/login/">LOG IN <LogIn className="button-icon" aria-hidden="true" /></Link>
            </div>
          </section>
        )}
        {state === 'error' && <p className="community-note error" role="alert">{error}</p>}
      </main>
    );
  }

  const bikePhoto = safeImage(rider.bike_photo_url);
  const hasFollows = rider.followers !== undefined; // false until supabase-follows.sql has run
  const firstName = (rider.full_name || rider.username).trim().split(/\s+/)[0];

  return (
    <main className="community-page rider-page">
      {back}
      <div className="dash-grid">
        <article className="rider-pass" aria-label={`${rider.full_name || rider.username}'s rider pass`}>
          <Calligraphy className="pass-watermark" />
          <header className="pass-top">
            <span>PFH RIDER PASS</span>
            <span>{'PFH-' + String(rider.id).replace(/-/g, '').slice(0, 6).toUpperCase()}</span>
          </header>
          <div className="pass-photo">
            <RiderAvatar rider={rider} className="rider-pass-avatar" />
          </div>
          <h1 className="rider-name">{rider.full_name || rider.username}</h1>
          <p className="pass-handle">@{rider.username}</p>
          {hasFollows && (
            <div className="rider-follow">
              <p className="rider-follow-counts">
                <button type="button" className="follow-count-button" onClick={() => setListTab('followers')}>
                  <strong>{follow.count}</strong> {follow.count === 1 ? 'follower' : 'followers'}
                </button>
                <button type="button" className="follow-count-button" onClick={() => setListTab('following')}>
                  <strong>{Number(rider.following) || 0}</strong> following
                </button>
              </p>
              {!isMe && (
                <button
                  type="button"
                  className={'button ' + (follow.on ? 'outline' : 'red') + ' rider-follow-button'}
                  aria-pressed={follow.on}
                  disabled={follow.busy}
                  onClick={toggleFollow}
                >
                  {follow.on ? 'FOLLOWING' : 'FOLLOW'}
                  {follow.busy
                    ? <LoaderCircle className="button-icon spin" aria-hidden="true" />
                    : follow.on ? <UserCheck className="button-icon" aria-hidden="true" /> : <UserPlus className="button-icon" aria-hidden="true" />}
                </button>
              )}
              {follow.error && <p className="rider-follow-error" role="alert">{follow.error}</p>}
            </div>
          )}
          <dl className="pass-details">
            <div><dt>Machine</dt><dd>{rider.bike_name || '—'}</dd></div>
            <div><dt>Engine</dt><dd>{rider.bike_cc ? `${rider.bike_cc} CC` : '—'}</dd></div>
            <div><dt>Home city</dt><dd>{rider.city || '—'}</dd></div>
            <div><dt>Member since</dt><dd>{joinedLabel(rider.joined_at) || '—'}</dd></div>
          </dl>
          <footer className="pass-foot">RIDE SAFE. RIDE TOGETHER.</footer>
        </article>

        <div className="dash-side">
          <article
            className={'dash-tile garage-tile' + (bikePhoto ? ' has-photo' : '')}
            style={bikePhoto ? { '--bike-photo': `url(${JSON.stringify(bikePhoto)})` } : undefined}
          >
            <p className="eyebrow">{isMe ? 'YOUR MACHINE' : `${firstName.toUpperCase()}'S MACHINE`}</p>
            <h3>{rider.bike_name || 'Bike not added yet'}</h3>
            <p className="garage-cc">{rider.bike_cc || '—'}<span>CC</span></p>
          </article>

          <article className="dash-tile rider-story">
            <p className="eyebrow">RIDER STORY</p>
            {rider.bio
              ? <p className="rider-bio">{rider.bio}</p>
              : <p className="tile-note">{isMe ? 'You haven’t written a bio yet.' : `${firstName} hasn’t written a bio yet.`}</p>}
            {isMe && (
              <Link className="button outline rider-edit" href="/profile/#edit">
                EDIT YOUR PROFILE <UserPen className="button-icon" aria-hidden="true" />
              </Link>
            )}
          </article>
        </div>
      </div>
      {listTab && (
        <FollowersDialog
          key={rider.id}
          rider={rider}
          initialTab={listTab}
          counts={{ followers: follow.count, following: Number(rider.following) || 0 }}
          onClose={closeList}
        />
      )}
    </main>
  );
}
