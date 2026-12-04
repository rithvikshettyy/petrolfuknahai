import { PFH } from './pfh';
import { normalizeCity } from './cities';

// Only https storage images (or local previews) are shown.
export function safeImage(value) {
  if (typeof value === 'string' && value.startsWith('/assets/')) return value; // site's own images
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'blob:' ? url.href : null;
  } catch {
    return null;
  }
}

export const initialsOf = name =>
  (name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'PFH';

export const joinedLabel = value =>
  value ? new Date(value).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '';

export const riderHref = username => '/rider/?u=' + encodeURIComponent(username);

// Dev-only sample data for `?preview` while running `npm run dev`.
export const isPreview = () =>
  process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('preview');

const monthsAgo = n => { const d = new Date(); d.setMonth(d.getMonth() - n); return d.toISOString(); };
export const PREVIEW_RIDERS = [
  { id: 'p1', username: 'aadida7', full_name: 'Aaditya Naik', city: 'Mumbai', bike_name: 'Vstorm', bike_cc: 248, bio: 'Sunrise ghats and chai stops. Founder-ish, sweeper on most rides.', avatar_url: '', bike_photo_url: '/assets/gallery/img_7050.webp', joined_at: monthsAgo(9), followers: 5, following: 4, followed_by_me: false },
  { id: 'p2', username: 'saif_rides', full_name: 'Saif Shaikh', city: 'Mumbai', bike_name: 'KTM Duke', bike_cc: 390, bio: 'Night runs on Marine Drive.', avatar_url: '', bike_photo_url: '', joined_at: monthsAgo(8), followers: 3, following: 2, followed_by_me: true },
  { id: 'p3', username: 'chinmay', full_name: 'Chinmay', city: 'thane', bike_name: 'Royal Enfield Hunter', bike_cc: 350, bio: '', avatar_url: '', bike_photo_url: '/assets/gallery/img_7115.webp', joined_at: monthsAgo(7), followers: 2, following: 3, followed_by_me: false },
  { id: 'p4', username: 'abhi_y', full_name: 'Abhishek Yadav', city: 'Navi Mumbai', bike_name: 'Yamaha R15', bike_cc: 155, bio: 'Corners over straights.', avatar_url: '', bike_photo_url: '', joined_at: monthsAgo(5), followers: 1, following: 1, followed_by_me: true },
  { id: 'p5', username: 'nimish_b', full_name: 'Nimish Bandal', city: 'Pune', bike_name: 'Triumph Speed 400', bike_cc: 398, bio: '', avatar_url: '', bike_photo_url: '/assets/gallery/img_7076.webp', joined_at: monthsAgo(2), followers: 0, following: 2, followed_by_me: false },
  { id: 'p6', username: 'riya_rides', full_name: 'Riya Desai', city: 'mumbai ', bike_name: 'Honda CB350', bike_cc: 348, bio: 'First long ride was Lonavala with PFH.', avatar_url: '', bike_photo_url: '', joined_at: monthsAgo(1), followers: 1, following: 0, followed_by_me: false },
];
export const PREVIEW_ME = 'p1';

// Older profiles were saved with free-typed cities ("thane", "THANE"); show one spelling.
const tidy = rider => ({ ...rider, city: normalizeCity(rider.city) });

// Returns { riders, me } where `me` is the signed-in rider's id, or throws.
// error.code 'signed_out' when nobody is logged in; 'not_setup' when the SQL hasn't been run.
export async function fetchRiders(username) {
  if (isPreview()) {
    const riders = username ? PREVIEW_RIDERS.filter(r => r.username.toLowerCase() === username.toLowerCase()) : PREVIEW_RIDERS;
    return { riders: riders.map(tidy), me: PREVIEW_ME };
  }
  const token = await PFH.accessToken();
  if (!token) { const e = new Error('Log in to see the PFH community.'); e.code = 'signed_out'; throw e; }
  const me = PFH.session()?.user?.id || null;
  try {
    const rows = await PFH.request('/rest/v1/rpc/community_riders', { method: 'POST', token, body: username ? { p_username: username } : {} });
    return { riders: Array.isArray(rows) ? rows.map(tidy) : [], me };
  } catch (error) {
    if (error.code === 'PGRST202' || error.status === 404) {
      const e = new Error('The community directory isn’t switched on yet. An admin needs to run supabase-community.sql.');
      e.code = 'not_setup';
      throw e;
    }
    throw error;
  }
}

// Follow or unfollow a rider. Throws with code 'not_setup' if supabase-follows.sql hasn't been run.
export async function setFollow(riderId, follow) {
  if (isPreview()) return;
  const token = await PFH.accessToken();
  const me = PFH.session()?.user?.id;
  if (!token || !me) { const e = new Error('Log in to follow riders.'); e.code = 'signed_out'; throw e; }
  try {
    if (follow) {
      await PFH.request('/rest/v1/follows', {
        method: 'POST',
        token,
        body: { follower_id: me, following_id: riderId },
        headers: { Prefer: 'return=minimal,resolution=ignore-duplicates' },
      });
    } else {
      await PFH.request(`/rest/v1/follows?follower_id=eq.${encodeURIComponent(me)}&following_id=eq.${encodeURIComponent(riderId)}`, {
        method: 'DELETE',
        token,
        headers: { Prefer: 'return=minimal' },
      });
    }
  } catch (error) {
    if (error.code === 'PGRST205' || error.code === '42P01' || error.status === 404) {
      const e = new Error('Following isn’t switched on yet. An admin needs to run supabase-follows.sql.');
      e.code = 'not_setup';
      throw e;
    }
    throw error;
  }
}

const PREVIEW_FOLLOWER_IDS = ['p2', 'p3', 'p5', 'p6'];

// Who follows the signed-in rider, and who they follow, as community rider cards.
// Riders who hide themselves from the community are only counted (hiddenFollowers / hiddenFollowing).
// Throws with code 'not_setup' if supabase-follows.sql hasn't been run.
export async function fetchConnections() {
  if (isPreview()) {
    const others = PREVIEW_RIDERS.filter(r => r.id !== PREVIEW_ME).map(tidy);
    return {
      followers: others.filter(r => PREVIEW_FOLLOWER_IDS.includes(r.id)),
      following: others.filter(r => r.followed_by_me),
      hiddenFollowers: 1,
      hiddenFollowing: 0,
    };
  }
  const token = await PFH.accessToken();
  const me = PFH.session()?.user?.id;
  if (!token || !me) { const e = new Error('Log in to see your followers.'); e.code = 'signed_out'; throw e; }
  let rows;
  try {
    rows = await PFH.request(
      `/rest/v1/follows?select=follower_id,following_id,created_at&or=(follower_id.eq.${me},following_id.eq.${me})&order=created_at.desc`,
      { token },
    );
  } catch (error) {
    if (error.code === 'PGRST205' || error.code === '42P01' || error.status === 404) {
      const e = new Error('Following isn’t switched on yet.');
      e.code = 'not_setup';
      throw e;
    }
    throw error;
  }
  const { riders } = await fetchRiders();
  const byId = new Map(riders.map(r => [r.id, r]));
  const followerIds = rows.filter(r => r.following_id === me).map(r => r.follower_id);
  const followingIds = rows.filter(r => r.follower_id === me).map(r => r.following_id);
  const pick = ids => ids.map(id => byId.get(id)).filter(Boolean);
  const followers = pick(followerIds), following = pick(followingIds);
  return {
    followers,
    following,
    hiddenFollowers: followerIds.length - followers.length,
    hiddenFollowing: followingIds.length - following.length,
  };
}

// Who follows a rider, and who they follow (visible riders only), for the profile page lists.
// Throws with code 'not_setup' if supabase-follow-lists.sql hasn't been run.
export async function fetchRiderFollows(riderId) {
  if (isPreview()) {
    const others = PREVIEW_RIDERS.filter(r => r.id !== riderId).map(tidy);
    const n = parseInt(String(riderId).replace(/\D/g, ''), 10) || 1;
    return { followers: others.slice(0, Math.min(others.length, n % 4 + 1)), following: others.slice(-((n % 3) + 1)) };
  }
  const token = await PFH.accessToken();
  if (!token) { const e = new Error('Log in to see followers.'); e.code = 'signed_out'; throw e; }
  let rows;
  try {
    rows = await PFH.request('/rest/v1/rpc/rider_follows', { method: 'POST', token, body: { p_rider: riderId } });
  } catch (error) {
    if (error.code === 'PGRST202' || error.status === 404) {
      const e = new Error('Follower lists aren’t switched on yet. An admin needs to run supabase-follow-lists.sql.');
      e.code = 'not_setup';
      throw e;
    }
    throw error;
  }
  const { riders } = await fetchRiders();
  const byId = new Map(riders.map(r => [r.id, r]));
  const pick = kind => (rows || []).filter(r => r.kind === kind).map(r => byId.get(r.rider_id)).filter(Boolean);
  return { followers: pick('follower'), following: pick('following') };
}
