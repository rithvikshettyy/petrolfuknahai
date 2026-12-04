import { PFH } from './pfh';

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
  { id: 'p1', username: 'aadida7', full_name: 'Aaditya Naik', city: 'Mumbai', bike_name: 'Vstorm', bike_cc: 248, bio: 'Sunrise ghats and chai stops. Founder-ish, sweeper on most rides.', avatar_url: '', bike_photo_url: '/assets/gallery/img_7050.webp', joined_at: monthsAgo(9) },
  { id: 'p2', username: 'saif_rides', full_name: 'Saif Shaikh', city: 'Mumbai', bike_name: 'KTM Duke', bike_cc: 390, bio: 'Night runs on Marine Drive.', avatar_url: '', bike_photo_url: '', joined_at: monthsAgo(8) },
  { id: 'p3', username: 'chinmay', full_name: 'Chinmay', city: 'Thane', bike_name: 'Royal Enfield Hunter', bike_cc: 350, bio: '', avatar_url: '', bike_photo_url: '/assets/gallery/img_7115.webp', joined_at: monthsAgo(7) },
  { id: 'p4', username: 'abhi_y', full_name: 'Abhishek Yadav', city: 'Navi Mumbai', bike_name: 'Yamaha R15', bike_cc: 155, bio: 'Corners over straights.', avatar_url: '', bike_photo_url: '', joined_at: monthsAgo(5) },
  { id: 'p5', username: 'nimish_b', full_name: 'Nimish Bandal', city: 'Pune', bike_name: 'Triumph Speed 400', bike_cc: 398, bio: '', avatar_url: '', bike_photo_url: '/assets/gallery/img_7076.webp', joined_at: monthsAgo(2) },
  { id: 'p6', username: 'riya_rides', full_name: 'Riya Desai', city: 'Mumbai', bike_name: 'Honda CB350', bike_cc: 348, bio: 'First long ride was Lonavala with PFH.', avatar_url: '', bike_photo_url: '', joined_at: monthsAgo(1) },
];
export const PREVIEW_ME = 'p1';

// Returns { riders, me } where `me` is the signed-in rider's id, or throws.
// error.code 'signed_out' when nobody is logged in; 'not_setup' when the SQL hasn't been run.
export async function fetchRiders(username) {
  if (isPreview()) {
    const riders = username ? PREVIEW_RIDERS.filter(r => r.username.toLowerCase() === username.toLowerCase()) : PREVIEW_RIDERS;
    return { riders, me: PREVIEW_ME };
  }
  const token = await PFH.accessToken();
  if (!token) { const e = new Error('Log in to see the PFH community.'); e.code = 'signed_out'; throw e; }
  const me = PFH.session()?.user?.id || null;
  try {
    const rows = await PFH.request('/rest/v1/rpc/community_riders', { method: 'POST', token, body: username ? { p_username: username } : {} });
    return { riders: Array.isArray(rows) ? rows : [], me };
  } catch (error) {
    if (error.code === 'PGRST202' || error.status === 404) {
      const e = new Error('The community directory isn’t switched on yet. An admin needs to run supabase-community.sql.');
      e.code = 'not_setup';
      throw e;
    }
    throw error;
  }
}
