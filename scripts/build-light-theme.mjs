// Builds app/theme-light.css from app/globals.css.
// Every colour in the dark design is mapped to a light-mode equivalent and emitted under
// html[data-theme=light], so the light theme stays in step with the main stylesheet.
// Areas that sit on top of photos keep their dark look (see PHOTO_SCOPES).
// Run after changing colours in globals.css:  npm run theme
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = new URL('../app/globals.css', import.meta.url);
const OUT = new URL('../app/theme-light.css', import.meta.url);
const ROOT = 'html[data-theme=light]';

// Selectors containing these keep their dark colours: text and overlays drawn over photos,
// solid red buttons and badges, and the full-screen image cropper.
const PHOTO_SCOPES = [
  /\.hero(?![\w-])/, /\.hero-/, /\.community-image/, /\.ride-photo/, /\.auth-art/, /\.crew-hero/, /\.crew-photo/,
  /\.has-photo/, /\.ride-card-poster/, /\.rider-card-cover/, /\.rider-card-you/, /\.cropper/, /\.dash-hero/,
  /\.gallery/,/\.rides-banner/, /\.ride-card-banner img/, /\.pass-foot/, /\.button\.red/,
  /\.red(?![\w-])/, /\[aria-pressed=true\]/, /\.theme-swatch/, /\.follow-row-button(?!\.on)/, /\.followers-overlay/, /\.notify-badge/, /\.notify-follow(?!\.on)/,
];

const COLOR_PROPS = /^(color|background(-color|-image)?|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|box-shadow|text-shadow|fill|stroke|caret-color|accent-color|text-decoration-color|column-rule|-webkit-text-stroke(-color)?|--[\w-]+)$/;
const SHADOW_PROPS = /^(box-shadow|text-shadow)$/;
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|(?<![\w-])(?:white|black)(?![\w-])/g;

// ---------- colour maths ----------
function parse(token) {
  if (token === 'white') return [255, 255, 255, 1];
  if (token === 'black') return [0, 0, 0, 1];
  if (token.startsWith('rgb')) {
    const [r, g, b, a = 1] = token.slice(token.indexOf('(') + 1, -1).split(/[\s,/]+/).filter(Boolean).map(Number);
    return [r, g, b, a];
  }
  let h = token.slice(1);
  if (h.length <= 4) h = [...h].map(c => c + c).join('');
  const n = i => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function fromHsl(h, s, l) {
  if (s === 0) return [l, l, l].map(v => Math.round(v * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255));
}
const hex = ([r, g, b, a]) => '#' + [r, g, b, ...(a < 1 ? [Math.round(a * 255)] : [])].map(v => v.toString(16).padStart(2, '0')).join('');

// kind: 'shadow' | 'border' | 'fill' (backgrounds, text and everything else)
function mapColor(token, kind) {
  const [r, g, b, a] = parse(token);
  const [h, s, l] = toHsl([r, g, b]);
  if (kind === 'shadow' && l < 0.2) return hex([0, 0, 0, Math.min(a, 1) * 0.22]);       // softer shadows on light paper
  const neutral = s < 0.25 || l < 0.12 || l > 0.92;
  if (neutral) {
    // Dark surfaces become light paper; light text becomes ink. Keep the faint warm/green tint.
    // Page background → soft grey paper; raised dark surfaces → white cards; borders keep visible contrast.
    // Text never lighter than 0.48, so dim dark-mode captions stay readable (about 4:1) on light paper.
    const nl = l >= 0.35 || kind === 'text' ? Math.min(0.05 + (1 - l) * 0.75, kind === 'text' ? 0.48 : 1)
      : kind === 'border' ? 1 - l * 0.75
      : l < 0.09 ? 0.955
      : 1 - (l - 0.09) * 0.45;
    return hex([...fromHsl(h, Math.min(s, 0.12), nl), a]);
  }
  if (l > 0.62) return hex([...fromHsl(h, Math.min(s, 0.7), 0.36), a]);   // pale status text → readable on white
  return null;                                                              // brand red and other strong colours stay
}

const kindOf = prop =>
  SHADOW_PROPS.test(prop) ? 'shadow'
  : /^(border|outline|column-rule|-webkit-text-stroke|--line)/.test(prop) ? 'border'
  : /^(color|fill|stroke|caret-color|text-decoration-color|--white|--muted)$/.test(prop) ? 'text'
  : 'fill';

function mapValue(value, prop) {
  if (/url\(/.test(value)) return null;                                      // photos and their overlays
  let changed = false;
  const out = value.replace(COLOR_RE, token => {
    const next = mapColor(token, kindOf(prop));
    if (!next || next === token) return token;
    changed = true;
    return next;
  });
  return changed ? out : null;
}

// ---------- tiny CSS walker (enough for this stylesheet) ----------
function splitTop(text, sep) {
  const parts = []; let depth = 0, quote = null, start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === sep && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  return parts;
}

function* blocks(css) {
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) return;
    const prelude = css.slice(i, open).trim();
    let depth = 1, j = open + 1;
    for (; j < css.length && depth; j++) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; }
    yield { prelude, body: css.slice(open + 1, j - 1) };
    i = j;
  }
}

const prefix = sel => {
  sel = sel.trim();
  if (sel === ':root' || sel === 'html') return ROOT;
  if (sel.startsWith('html')) return ROOT + sel.slice(4);
  return ROOT + ' ' + sel;
};

// "Dark islands": elements drawn over a photo (or the solid red banner) whose contents keep
// the dark-theme colours. Found automatically from rules that paint a photo, plus a few by hand.
const MANUAL_ISLANDS = ['.hero', '.crew-hero', '.rider-banner', '.cropper', '.dark-island', '.crew-member-photo', '.crew-mosaic'];
// Photo layers that sit beside (not around) their text.
const NOT_ISLANDS = new Set(['.hero-image', '.crew-hero-image']);
function findIslands(css) {
  const found = new Set(MANUAL_ISLANDS);
  const photo = /url\([^)]*\.(webp|jpe?g|png)|var\(--(bike-photo|ride-thumb)\)/;
  for (const m of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    if (!photo.test(m[2])) continue;
    for (const sel of splitTop(m[1], ',')) {
      const last = sel.trim().split(/[\s>+~]+/).pop().replace(/::?[\w-]+(\([^)]*\))?/g, '');
      const classes = last.match(/\.[\w-]+/g);
      if (classes) found.add(classes.join(''));
    }
  }
  return [...found].filter(sel => !NOT_ISLANDS.has(sel));
}

function themeRules(css, islands) {
  const out = [];
  const inIsland = `${ROOT} :is(${islands.join(',')}) `;
  for (const { prelude, body } of blocks(css)) {
    if (prelude.startsWith('@media') || prelude.startsWith('@supports')) {
      const inner = themeRules(body, islands);
      if (inner.length) out.push(`${prelude}{${inner.join('')}}`);
      continue;
    }
    if (prelude.startsWith('@')) continue;                                   // keyframes, font-face
    const mentionsIsland = s => islands.some(i => new RegExp(i.replace(/\./g, '\\.') + '(?![\\w-])').test(s));
    const all = splitTop(prelude, ',').map(s => s.trim()).filter(Boolean);
    const keep = s => PHOTO_SCOPES.some(re => re.test(s)) || mentionsIsland(s);
    const selectors = all.filter(s => !keep(s));
    // Kept selectors (red buttons, pressed tabs, photo areas) re-stated with the same prefix, so the
    // light rules for their base classes can't out-rank them. Values are unchanged.
    const kept = all.filter(keep);
    if (kept.length) {
      const original = splitTop(body, ';').map(x => x.trim()).filter(d => {
        const prop = d.slice(0, d.indexOf(':')).trim();
        const value = d.slice(d.indexOf(':') + 1);
        return COLOR_PROPS.test(prop) && !prop.startsWith('--') && (new RegExp(COLOR_RE.source).test(value) || /var\(--/.test(value));
      });
      if (original.length) out.push(`${kept.map(prefix).join(',')}{${original.join(';')}}`);
    }
    if (!selectors.length) continue;
    const light = [], dark = [];
    for (const d of splitTop(body, ';').map(x => x.trim()).filter(Boolean)) {
      const colon = d.indexOf(':');
      const prop = d.slice(0, colon).trim(), value = d.slice(colon + 1).trim();
      if (!COLOR_PROPS.test(prop) || prop.startsWith('--')) {
        if (prop.startsWith('--') && COLOR_PROPS.test(prop)) {
          const next = mapValue(value, prop);
          if (next) light.push(`${prop}:${next}`);
        }
        continue;
      }
      const important = /!important$/.test(value) ? '!important' : '';
      const next = mapValue(value.replace(/\s*!important$/, ''), prop);
      if (next) { light.push(`${prop}:${next}${important}`); dark.push(`${prop}:${value}`); }
    }
    if (!light.length) continue;
    out.push(`${selectors.map(prefix).join(',')}{${light.join(';')}}`);
    // Same element inside a dark island: put the original colours back (one extra class wins).
    // Covers both "inside an island" and "the selector's first element is the island itself".
    const isl = `:is(${islands.join(',')})`;
    const islandSel = selectors.filter(s => !/^(:root|html|body)\b/.test(s)).flatMap(s => {
      const [first, ...rest] = s.split(/(?=[\s>+~])/);
      const head = first.replace(/((::?[\w-]+(\([^)]*\))?)*)$/, pseudo => isl + pseudo);
      return [inIsland + s, ROOT + ' ' + head + rest.join('')];
    });
    if (dark.length && islandSel.length) out.push(`${islandSel.join(',')}{${dark.join(';')}}`);
  }
  return out;
}

const css = readFileSync(SRC, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const islands = findIslands(css);

// Hand-tuned pieces the mapping can't infer.
const MANUAL = `
${ROOT}{color-scheme:light}
${ROOT} input,${ROOT} select{color-scheme:light}
/* Dark islands keep the dark palette (custom properties and inherited text colour). */
${islands.map(i => ROOT + ' ' + i).join(',')}{--bg:#111110;--surface:#1b1b19;--line:#343431;--white:#f3f2ec;--muted:#92938b;color:#f3f2ec;color-scheme:dark}
`;

const rules = themeRules(css, islands);
writeFileSync(OUT, `/* GENERATED by scripts/build-light-theme.mjs from globals.css. Do not edit by hand: run \`npm run theme\`. */\n${MANUAL.trim()}\n${rules.join('\n')}\n`);
console.log(`theme-light.css: ${rules.length} rules; dark islands: ${islands.join(' ')}`);
