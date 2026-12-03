'use client';
import { useCallback, useRef, useState } from 'react';

// Runs one form action at a time and reports progress/errors as a status message.
export function useSubmit(initialMessage = null) {
  const [pending, setPending] = useState(null);
  const [message, setMessage] = useState(initialMessage);
  const busy = useRef(false);
  const run = useCallback(async (pendingText, action) => {
    if (busy.current) return;
    busy.current = true;
    setPending(pendingText);
    setMessage({ text: pendingText });
    try { await action(); }
    catch (error) { setMessage({ text: error.message || 'Something went wrong. Please try again.', type: 'error' }); }
    finally { busy.current = false; setPending(null); }
  }, []);
  return { pending, message, setMessage, run };
}
