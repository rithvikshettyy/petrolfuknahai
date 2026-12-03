# PFH — Petrol Fukna Hai

The PFH website, built with Next.js (App Router) and exported as a static site.

## Run

```
npm install
npm run dev      # http://localhost:3000
npm run build    # static site written to out/
npm start        # serve out/ locally
```

Routes: `/`, `/login/`, `/signup/`, `/reset/` and `/profile/`. Upload the contents of `out/` to any static host, or deploy the project to Vercel.

## Layout

- `app/` — routes (`page.jsx` per route), root `layout.jsx`, `globals.css`.
- `components/` — header, rides list, caption tool, auth forms, profile view.
- `lib/pfh.js` — Supabase Auth/REST/Storage client (plain `fetch`). `lib/useAuthCallback.js` handles email-link callbacks.
- `public/assets/` — logo mark, avatar and road illustration.

## Preserved features

- Home, Rides, Community and Instagram navigation.
- Original PFH Instagram account and WhatsApp invitation.
- Rider login and signup, including full name, date of birth, username, email, bike, engine capacity and city.
- Authenticated rider profile, avatar upload, 500-character bio, saving and logout.
- Instagram caption and hashtag generation, with copy support.
- Live upcoming rides when the Supabase `rides` table is available; useful empty and unavailable states otherwise.

## Supabase setup

`lib/pfh.js` contains the public URL and publishable key from the supplied project; override them with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_KEY` in `.env.local`. The browser never uses a service-role key. This rebuild cannot restore a paused/deleted project, repair a wrong key, or change dashboard settings without access to the project.

1. Confirm the original Supabase project is active and email/password authentication is enabled.
2. Under Authentication → URL Configuration, set Site URL to the eventual website origin. Add these exact Redirect URLs: `<origin>/profile/` and `<origin>/reset/`. For local testing, also add `http://localhost:3000/profile/` and `http://localhost:3000/reset/`. The private Sites review URL is `https://pfh-rider-community.mcpatil.chatgpt.site`; publication must succeed before using it.
3. Sign up, confirm email if requested, then log in. Existing passwords are left unchanged.
4. For profile photos, the public `rider-avatars` bucket must exist and allow authenticated users to upload into their own user-ID folder. Review and run `supabase-setup.sql` in the project SQL editor if this bucket is not set up.
5. Upcoming rides are optional. The same SQL file includes a minimal `rides` table with public reads for announced upcoming rides. Add real rides using the Supabase dashboard; no sample rides or registrations are presented as real.

Account details initially live in the authenticated user's own Auth metadata. If an existing `profiles` row is readable, that row is used for display and bio/avatar updates; its existing row-level security must allow its owner to read/update it. If no row is available, the app loads and saves the user's own metadata instead. Missing profile-table setup therefore does not prevent the rider from opening their profile. No automatic schema changes or migrations are applied to the live project.

Avatar uploads retain the previous object. If an upload succeeds but profile saving fails, an unreferenced object may remain for administrator cleanup.

## Design and assets

Black, white and PFH red; Prefectura display typography (`app/fonts/`, free for commercial use) with Barlow for body text; mobile navigation; clear field labels; keyboard focus; reduced-motion support. PFH is rendered as a typographic wordmark. The supplied logo image could not be downloaded in this environment, so its bitmap is not bundled. Replace the header wordmark with your supplied image if you want the exact logo artwork.

The hero and the Instagram grid use PFH's own shoot photos: optimized WebP copies in `public/assets/hero*.webp` and `public/assets/gallery/` (the original JPGs stay in `public/assets/`). Each grid photo links to the official PFH account. The community panel, rides card and login/signup panels use `public/assets/community.webp`, `rides.webp`, `auth-login.webp` and `auth-signup.webp`. No remote photos remain. A bundled original vector road illustration supplies a fallback when remote photos are blocked; local font fallbacks work without Google Fonts.

## Verification

Run `npm test` (mocked tests for login, session storage, refresh, network failure, rejected credentials, callback verification, signup, password recovery and logout) and `npm run build` (compiles and prerenders every route).

Live Supabase login, email delivery, storage policies and real account data require the actual project and were not end-to-end verified. Local browser preview and publication may also depend on environment network permissions; do not infer successful deployment from a created Site ID.
