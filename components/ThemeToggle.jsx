'use client';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveTheme, savedTheme, setTheme } from '@/lib/theme';

// Sun/moon button that flips between light and dark. Used in the header for logged-out visitors.
export default function ThemeToggle({ className = '' }) {
  const [theme, setThemeState] = useState('dark'); // what is showing now
  useEffect(() => {
    setThemeState(resolveTheme(savedTheme()));
    const onTheme = event => setThemeState(resolveTheme(event.detail));
    window.addEventListener('pfh:theme', onTheme);
    return () => window.removeEventListener('pfh:theme', onTheme);
  }, []);

  const next = theme === 'light' ? 'dark' : 'light';
  return (
    <button
      type="button"
      className={'theme-toggle ' + className}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => setTheme(next)}
    >
      {theme === 'light' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
    </button>
  );
}
