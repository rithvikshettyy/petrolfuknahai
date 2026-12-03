# PFH — Petrol Fukna Hai

A responsive rebuild of the supplied PFH website, using plain HTML, CSS and JavaScript. No install or build step is needed.

## Run

Open this directory in VS Code and use Live Server on `dist/index.html`, or run `python -m http.server 4173 --directory dist` and open `http://localhost:4173`.

The pages are `index.html`, `login.html`, `signup.html`, `reset.html` and `profile.html`. Keep the files inside `dist` together when uploading to a static host.

## Preserved features

- Home, Rides, Community and Instagram navigation.
- Original PFH Instagram account and WhatsApp invitation.
- Rider login and signup, including full name, date of birth, username, email, bike, engine capacity and city.
- Authenticated rider profile, avatar upload, 500-character bio, saving and logout.
- Instagram caption and hashtag generation, with copy support.
- Live upcoming rides when the Supabase `rides` table is available; useful empty and unavailable states otherwise.

## Supabase setup

`dist/app.js` contains the public URL and publishable key from the supplied project. The browser never uses a service-role key. This rebuild cannot restore a paused/deleted project, repair a wrong key, or change dashboard settings without access to the project.

1. Confirm the original Supabase project is active and email/password authentication is enabled.
2. Under Authentication → URL Configuration, set Site URL to the eventual website origin. Add these exact Redirect URLs: `<origin>/profile.html` and `<origin>/reset.html`. For local testing, also add `http://localhost:4173/profile.html` and `http://localhost:4173/reset.html` (or the actual Live Server origin). The private Sites review URL is `https://pfh-rider-community.mcpatil.chatgpt.site`; publication must succeed before using it.
3. Sign up, confirm email if requested, then log in. Existing passwords are left unchanged.
4. For profile photos, the public `rider-avatars` bucket must exist and allow authenticated users to upload into their own user-ID folder. Review and run `supabase-setup.sql` in the project SQL editor if this bucket is not set up.
5. Upcoming rides are optional. The same SQL file includes a minimal `rides` table with public reads for announced upcoming rides. Add real rides using the Supabase dashboard; no sample rides or registrations are presented as real.

Account details initially live in the authenticated user's own Auth metadata. If an existing `profiles` row is readable, that row is used for display and bio/avatar updates; its existing row-level security must allow its owner to read/update it. If no row is available, the app loads and saves the user's own metadata instead. Missing profile-table setup therefore does not prevent the rider from opening their profile. No automatic schema changes or migrations are applied to the live project.

Avatar uploads retain the previous object. If an upload succeeds but profile saving fails, an unreferenced object may remain for administrator cleanup.

## Design and assets

Black, white and PFH red; condensed display typography; mobile navigation; clear field labels; keyboard focus; reduced-motion support. PFH is rendered as a typographic wordmark. The supplied logo image could not be downloaded in this environment, so its bitmap is not bundled. Replace the header wordmark with your supplied image if you want the exact logo artwork.

Editorial photographs are remote Unsplash images rather than a live Instagram feed or PFH ride photographs. Each photo links to the official PFH account. A bundled original vector road illustration supplies a fallback when remote photos are blocked; local font fallbacks work without Google Fonts. Remote photographs/fonts require internet access.

## Verification

Run `node --check dist/app.js`, `node --check dist/auth.js` and `node --test tests/auth.test.cjs`. Mocked tests cover login requests/session storage, refresh, network failure, rejected credentials, callback verification and logout. `python tests/check_links.py` checks local links, scripts, assets and section anchors.

Live Supabase login, email delivery, storage policies and real account data require the actual project and were not end-to-end verified. Local browser preview and publication may also depend on environment network permissions; do not infer successful deployment from a created Site ID.
