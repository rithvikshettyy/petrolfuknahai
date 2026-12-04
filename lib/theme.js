// Site theme: 'dark' (default), 'light' or 'system'. Stored per device.
export const THEME_KEY = 'pfh.theme';
const COLORS = { dark: '#111110', light: '#f3f3f2' };

// Runs in <head> before first paint so the page never flashes the wrong theme.
export const THEME_BOOT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';if(t==='light')document.documentElement.setAttribute('data-theme','light')}catch(e){}})()`;

export function savedTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch { return 'dark'; }
}

export const resolveTheme = choice =>
  choice === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : choice === 'light' ? 'light' : 'dark';

export function applyTheme(choice) {
  const theme = resolveTheme(choice);
  const root = document.documentElement;
  if (theme === 'light') root.setAttribute('data-theme', 'light');
  else root.removeAttribute('data-theme');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme]);
}

export function setTheme(choice) {
  try {
    if (choice === 'dark') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch { /* private mode: still apply for this page */ }
  applyTheme(choice);
  // Lets other open controls (settings page, user menu) show the new choice.
  window.dispatchEvent(new CustomEvent('pfh:theme', { detail: choice }));
}
