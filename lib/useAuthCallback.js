'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PFH } from './pfh';

let inflight = null;

// Shares one in-flight callback check, so React Strict Mode's double effect run cannot consume it twice.
function consumeOnce() {
  if (inflight) return inflight;
  if (!/(access_token|error_description)=/.test(location.hash)) return Promise.resolve(null);
  inflight = PFH.consumeCallback().finally(() => { inflight = null; });
  return inflight;
}

// Handles Supabase email-link callbacks on the auth pages.
// Returns { ready, type, error }; a recovery link opened elsewhere is sent to the reset page.
export function useAuthCallback({ isResetPage = false } = {}) {
  const router = useRouter();
  const [state, setState] = useState({ ready: false, type: null, error: null });
  useEffect(() => {
    let active = true;
    consumeOnce().then(
      type => {
        if (!active) return;
        if (type === 'recovery' && !isResetPage) { router.replace('/reset/?recovery=1'); return; }
        setState({ ready: true, type, error: null });
      },
      error => { if (active) setState({ ready: true, type: null, error: error.message }); },
    );
    return () => { active = false; };
  }, [isResetPage, router]);
  return state;
}
