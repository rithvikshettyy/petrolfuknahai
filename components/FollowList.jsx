'use client';
import { ArrowRight, LoaderCircle, UserCheck, UserPlus, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RiderAvatar } from './CommunityView';
import { fetchConnections, riderHref, setFollow } from '@/lib/riders';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// plainLink: use a normal link (full page load), needed when moving between two /rider/ pages.
export function RiderRow({ rider, showFollowBack, onToggle, busy, plainLink = false }) {
  const RowLink = plainLink ? 'a' : Link;
  return (
    <li className="follow-row">
      <RowLink className="follow-row-link" href={riderHref(rider.username)}>
        <RiderAvatar rider={rider} className="follow-row-avatar" />
        <span className="follow-row-text">
          <strong>{rider.full_name || rider.username}</strong>
          <small>@{rider.username}{rider.bike_name ? ` · ${rider.bike_name}` : ''}{rider.city ? ` · ${rider.city}` : ''}</small>
        </span>
      </RowLink>
      {showFollowBack && (
        <button
          type="button"
          className={'follow-row-button' + (rider.followed_by_me ? ' on' : '')}
          aria-pressed={!!rider.followed_by_me}
          aria-label={`${rider.followed_by_me ? 'Unfollow' : 'Follow back'} ${rider.full_name || rider.username}`}
          disabled={busy}
          onClick={() => onToggle(rider)}
        >
          {busy ? <LoaderCircle className="spin" aria-hidden="true" /> : rider.followed_by_me ? <UserCheck aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
          <span>{rider.followed_by_me ? 'Following' : 'Follow back'}</span>
        </button>
      )}
      <ArrowRight className="follow-row-arrow" aria-hidden="true" />
    </li>
  );
}

// Dashboard section: the rider's followers and the riders they follow.
export default function FollowList({ onCounts }) {
  // state: 'loading' | 'ready' | 'hidden' (follows not set up / signed out) | 'error'
  const [state, setState] = useState('loading');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('followers');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  // Totals for the rider pass (hidden riders included).
  useEffect(() => {
    if (data) onCounts?.({ followers: data.followers.length + data.hiddenFollowers, following: data.following.length + data.hiddenFollowing });
  }, [data, onCounts]);

  // The pass links to #pack-followers / #pack-following: open the matching tab.
  useEffect(() => {
    const fromHash = () => {
      if (location.hash === '#pack-followers') setTab('followers');
      if (location.hash === '#pack-following') setTab('following');
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);

  useEffect(() => {
    let active = true;
    fetchConnections()
      .then(result => { if (active) { setData(result); setState('ready'); } })
      .catch(err => {
        if (!active) return;
        if (err.code === 'not_setup' || err.code === 'signed_out') setState('hidden');
        else { setError(err.message); setState('error'); }
      });
    return () => { active = false; };
  }, []);

  // Follow back / unfollow from the followers list; keeps both lists in step.
  async function toggle(rider) {
    const next = !rider.followed_by_me;
    setBusyId(rider.id);
    setError('');
    try {
      await setFollow(rider.id, next);
      setData(d => {
        const updated = { ...rider, followed_by_me: next };
        const following = next ? [updated, ...d.following.filter(r => r.id !== rider.id)] : d.following.filter(r => r.id !== rider.id);
        return { ...d, followers: d.followers.map(r => (r.id === rider.id ? updated : r)), following };
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (state === 'hidden') return null;

  const list = data ? data[tab] : [];
  const hidden = data ? (tab === 'followers' ? data.hiddenFollowers : data.hiddenFollowing) : 0;

  return (
    <section className="dash-follows" id="pack" aria-labelledby="dash-follows-title">
      <span id="pack-followers" className="pack-anchor" aria-hidden="true" />
      <span id="pack-following" className="pack-anchor" aria-hidden="true" />
      <div className="dash-follows-head">
        <div>
          <p className="eyebrow"><span className="tiny-line"></span> YOUR PACK</p>
          <h2 id="dash-follows-title">{tab === 'followers' ? 'FOLLOWERS.' : 'FOLLOWING.'}</h2>
        </div>
        {data && (
          <div className="community-tabs" role="group" aria-label="Show">
            <button type="button" aria-pressed={tab === 'followers'} onClick={() => setTab('followers')}>
              Followers <span>{data.followers.length + data.hiddenFollowers}</span>
            </button>
            <button type="button" aria-pressed={tab === 'following'} onClick={() => setTab('following')}>
              Following <span>{data.following.length + data.hiddenFollowing}</span>
            </button>
          </div>
        )}
      </div>

      {state === 'loading' && <p className="tile-note">Loading your pack…</p>}
      {state === 'error' && <p className="community-note error" role="alert">{error}</p>}

      {state === 'ready' && (
        <>
          {list.length ? (
            <ul className="follow-list">
              {list.map(rider => (
                <RiderRow
                  key={rider.id}
                  rider={rider}
                  showFollowBack={tab === 'followers'}
                  busy={busyId === rider.id}
                  onToggle={toggle}
                />
              ))}
            </ul>
          ) : !hidden && (
            <div className="follow-empty">
              <Users aria-hidden="true" />
              <p>{tab === 'followers' ? 'No followers yet. Ride with the pack and they’ll find you.' : 'You’re not following anyone yet.'}</p>
              <Link className="text-link" href="/community/">Find riders</Link>
            </div>
          )}
          {hidden > 0 && (
            <p className="follow-hidden">
              {list.length ? '+ ' : ''}{plural(hidden, 'rider', 'riders')} with a hidden profile.
            </p>
          )}
          {error && <p className="community-note error" role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
