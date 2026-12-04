'use client';
import { Bell, LoaderCircle, UserCheck, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RiderAvatar } from './CommunityView';
import { fetchFollowNotifications, followerProfiles, markNotificationsSeen, timeAgo } from '@/lib/notifications';
import { riderHref, setFollow } from '@/lib/riders';

const REFRESH_MS = 2 * 60 * 1000;

// Header bell: new followers since the rider last looked, with follow-back.
export default function NotificationBell() {
  const [feed, setFeed] = useState(null);       // { items, seenAt } | null (hidden)
  const [open, setOpen] = useState(false);
  const [profiles, setProfiles] = useState(null); // Map of rider id → rider, loaded on first open
  const [newSince, setNewSince] = useState('');   // marker used to highlight items while the panel is open
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  const refresh = useCallback(() => {
    fetchFollowNotifications().then(setFeed).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const onFocus = () => { if (document.visibilityState === 'visible') refresh(); };
    const timer = setInterval(onFocus, REFRESH_MS);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => { clearInterval(timer); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const onDown = e => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!feed) return null;

  const unread = feed.items.filter(item => item.created_at > (feed.seenAt || '')).length;

  function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    setError('');
    setNewSince(feed.seenAt || '');
    if (!profiles) followerProfiles().then(setProfiles).catch(err => setError(err.message));
    const latest = feed.items[0]?.created_at;
    if (unread && latest) {
      setFeed(f => ({ ...f, seenAt: latest }));
      markNotificationsSeen(latest);
    }
  }

  async function followBack(rider) {
    const next = !rider.followed_by_me;
    setBusyId(rider.id);
    setError('');
    try {
      await setFollow(rider.id, next);
      setProfiles(map => new Map(map).set(rider.id, { ...rider, followed_by_me: next }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="notify" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="notify-button"
        aria-expanded={open}
        aria-controls="notify-panel"
        aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
        onClick={toggle}
      >
        <Bell aria-hidden="true" />
        {unread > 0 && <span className="notify-badge" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notify-panel" id="notify-panel" role="region" aria-label="Notifications">
          <p className="notify-title">Notifications</p>
          {!feed.items.length && <p className="notify-empty">No notifications yet. When a rider follows you, it shows up here.</p>}
          {feed.items.length > 0 && !profiles && !error && <p className="notify-empty"><LoaderCircle className="spin" aria-hidden="true" /> Loading…</p>}
          {error && <p className="notify-empty error" role="alert">{error}</p>}
          {profiles && feed.items.length > 0 && (
            <ul className="notify-list">
              {feed.items.map(item => {
                const rider = profiles.get(item.follower_id);
                const fresh = item.created_at > newSince;
                return (
                  <li key={item.follower_id + item.created_at} className={'notify-item' + (fresh ? ' fresh' : '')}>
                    {rider ? (
                      <>
                        <Link className="notify-link" href={riderHref(rider.username)} onClick={() => setOpen(false)}>
                          <RiderAvatar rider={rider} className="notify-avatar" />
                          <span className="notify-text">
                            <span><strong>{rider.full_name || rider.username}</strong> started following you</span>
                            <small>{timeAgo(item.created_at)}</small>
                          </span>
                        </Link>
                        <button
                          type="button"
                          className={'notify-follow' + (rider.followed_by_me ? ' on' : '')}
                          aria-label={`${rider.followed_by_me ? 'Unfollow' : 'Follow back'} ${rider.full_name || rider.username}`}
                          aria-pressed={!!rider.followed_by_me}
                          disabled={busyId === rider.id}
                          onClick={() => followBack(rider)}
                        >
                          {busyId === rider.id ? <LoaderCircle className="spin" aria-hidden="true" /> : rider.followed_by_me ? <UserCheck aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
                        </button>
                      </>
                    ) : (
                      <span className="notify-link">
                        <span className="rider-avatar notify-avatar" aria-hidden="true">?</span>
                        <span className="notify-text">
                          <span>A rider with a hidden profile started following you</span>
                          <small>{timeAgo(item.created_at)}</small>
                        </span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Link className="notify-more" href="/profile/#pack-followers" onClick={() => setOpen(false)}>See all followers</Link>
        </div>
      )}
    </div>
  );
}
