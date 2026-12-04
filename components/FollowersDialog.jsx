'use client';
import { Users, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { RiderRow } from './FollowList';
import { fetchRiderFollows } from '@/lib/riders';

// Popup listing who follows a rider and who they follow. `counts` are the full totals
// (hidden riders included), so the difference is shown as "+N with a hidden profile".
export default function FollowersDialog({ rider, initialTab = 'followers', counts, onClose }) {
  const [tab, setTab] = useState(initialTab);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const panelRef = useRef(null);
  const name = (rider.full_name || rider.username).trim().split(/\s+/)[0];

  useEffect(() => {
    let active = true;
    fetchRiderFollows(rider.id)
      .then(result => { if (active) setData(result); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [rider.id]);

  useEffect(() => {
    const previous = document.activeElement;
    panelRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = event => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab' || !panelRef.current) return;
      // Keep keyboard focus inside the popup.
      const items = [...panelRef.current.querySelectorAll('a[href],button:not([disabled])')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);

  const list = data ? data[tab] : [];
  const hidden = data ? Math.max(0, (counts[tab] || 0) - list.length) : 0;

  return (
    <div className="followers-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="followers-dialog" role="dialog" aria-modal="true" aria-labelledby="followers-title" tabIndex={-1} ref={panelRef}>
        <header className="followers-head">
          <h2 id="followers-title">{tab === 'followers' ? `${name}’s followers` : `${name} follows`}</h2>
          <button type="button" className="followers-close" aria-label="Close" onClick={onClose}><X aria-hidden="true" /></button>
        </header>
        <div className="community-tabs" role="group" aria-label="Show">
          <button type="button" aria-pressed={tab === 'followers'} onClick={() => setTab('followers')}>
            Followers <span>{counts.followers}</span>
          </button>
          <button type="button" aria-pressed={tab === 'following'} onClick={() => setTab('following')}>
            Following <span>{counts.following}</span>
          </button>
        </div>

        <div className="followers-body">
          {error && <p className="community-note error" role="alert">{error}</p>}
          {!error && !data && <p className="tile-note">Loading…</p>}
          {data && (list.length ? (
            <ul className="follow-list single">
              {list.map(r => <RiderRow key={r.id} rider={r} plainLink />)}
            </ul>
          ) : !hidden && (
            <div className="follow-empty">
              <Users aria-hidden="true" />
              <p>{tab === 'followers' ? `No one follows ${name} yet.` : `${name} isn’t following anyone yet.`}</p>
              <Link className="text-link" href="/community/">Browse the community</Link>
            </div>
          ))}
          {data && hidden > 0 && (
            <p className="follow-hidden">{list.length ? '+ ' : ''}{hidden} {hidden === 1 ? 'rider' : 'riders'} with a hidden profile.</p>
          )}
        </div>
      </div>
    </div>
  );
}
