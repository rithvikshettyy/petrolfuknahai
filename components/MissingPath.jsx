'use client';

import { useEffect, useState } from 'react';

// Shows the address the rider tried to open. The 404 page is static, so the path is read in the browser.
export default function MissingPath() {
  const [path, setPath] = useState('');
  useEffect(() => {
    try { setPath(decodeURIComponent(window.location.pathname)); } catch { setPath(window.location.pathname); }
  }, []);
  if (!path || path === '/') return null;
  return <p className="nf-path"><span>You tried</span><code>{path}</code></p>;
}
