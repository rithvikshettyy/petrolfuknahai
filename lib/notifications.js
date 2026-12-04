import { PFH } from './pfh.js';
import { fetchRiders, isPreview, PREVIEW_RIDERS } from './riders';

// "New follower" notifications. A follow newer than the rider's last-seen marker is unread.
// The marker is saved in their account (so it carries across devices) and on this device.
const SEEN_KEY = 'pfh.notifications.seen';

const later = (a, b) => (!a ? b || '' : !b ? a : a > b ? a : b);
const localSeen = () => { try { return localStorage.getItem(SEEN_KEY) || ''; } catch { return ''; } };

// Returns { items: [{ follower_id, created_at }], seenAt } or null when follows aren't set up / signed out.
export async function fetchFollowNotifications() {
  if (isPreview()) {
    const ago = m => new Date(Date.now() - m * 60000).toISOString();
    const items = [
      { follower_id: 'p6', created_at: ago(4) },
      { follower_id: 'p3', created_at: ago(95) },
      { follower_id: 'hidden', created_at: ago(60 * 26) },
      { follower_id: 'p2', created_at: ago(60 * 24 * 6) },
    ];
    return { items, seenAt: later(localSeen(), ago(60 * 24 * 2)) };
  }
  const token = await PFH.accessToken();
  const me = PFH.session()?.user?.id;
  if (!token || !me) return null;
  try {
    const [items, user] = await Promise.all([
      PFH.request(`/rest/v1/follows?select=follower_id,created_at&following_id=eq.${me}&order=created_at.desc&limit=30`, { token }),
      PFH.user(),
    ]);
    return { items: Array.isArray(items) ? items : [], seenAt: later(localSeen(), user?.user_metadata?.notifications_seen_at) };
  } catch (error) {
    if (error.code === 'PGRST205' || error.code === '42P01' || error.status === 404) return null;
    throw error;
  }
}

// Riders for the follower ids (hidden riders are left out of the community list, so they stay unnamed).
export async function followerProfiles() {
  if (isPreview()) return new Map(PREVIEW_RIDERS.map(r => [r.id, r]));
  const { riders } = await fetchRiders();
  return new Map(riders.map(r => [r.id, r]));
}

// Mark everything up to `latest` (the newest follow's time, from the server clock) as read.
export async function markNotificationsSeen(latest) {
  if (!latest) return;
  try { localStorage.setItem(SEEN_KEY, latest); } catch { /* private mode */ }
  if (isPreview()) return;
  try {
    const user = await PFH.user();
    if (!user) return;
    const current = user.user_metadata?.notifications_seen_at;
    if (current && current >= latest) return;
    await PFH.updateMetadata({ ...(user.user_metadata || {}), notifications_seen_at: latest });
  } catch { /* the device marker still hides the badge here */ }
}

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
