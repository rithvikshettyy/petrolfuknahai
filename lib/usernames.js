import { PFH } from './pfh.js';

export const USERNAME_RE = /^[A-Za-z0-9_]{3,30}$/;
export const TAKEN_MESSAGE = 'That username is already taken. Try another one.';

// True when nobody else has this username (case-insensitive).
// If supabase-usernames.sql hasn't been run yet, the check is skipped (returns true).
export async function isUsernameAvailable(username) {
  if (!USERNAME_RE.test(username)) return false;
  let token = null;
  try { token = await PFH.accessToken(); } catch { /* signed out: anonymous check */ }
  try {
    const result = await PFH.request('/rest/v1/rpc/username_available', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { p_username: username },
    });
    return result !== false;
  } catch (error) {
    if (error.code === 'PGRST202' || error.status === 404) return true;
    throw error;
  }
}

// The database refuses a duplicate with a generic "Database error ..." from Supabase Auth.
export const looksLikeTaken = error =>
  error?.code === '23505' || /duplicate key|already (exists|taken)|database error (saving|updating)/i.test(error?.message || '');
