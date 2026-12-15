@AGENTS.md
CS2BioData: Project Context for Claude
About me
I'm Dev, a fresh B.Tech graduate applying for front-end / full-stack internships in India.
I built this project with AI help (Gemini), so I don't fully understand every part of it yet.
Explain every change in simple words: what was wrong, what you changed, and why. After each step, give me one likely interview question about it, with a short answer.
About the project
CS2BioData: a Counter-Strike 2 player lookup site (Steam profile, Premier rating, FACEIT Elo, leaderboards, match history).
Live site: https://www.cs2biotdata.me/ (Heroku). Heroku runs both the website (web dyno) and the Steam Game Coordinator worker (worker dyno); see Procfile and workers/. Vercel is not used.
Stack: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4, MongoDB (mongodb + mongoose), Better Auth (installed), zod, TanStack Query, Sentry, three.js (3D inspect modal).
Data flow: Steam Web API + FACEIT API fetch live data → MongoDB stores users, matches, leaderboard and cached players.
Real secrets live in Heroku Config Vars. Locally they go in .env.local (git-ignored).
Safety rules (always follow)
Work only on the polish branch. Never push to main. I will review and merge myself.
Never write real secrets into code and never commit any .env file. Use process.env.X with no hardcoded fallback.
Don't use the production MongoDB from my machine for destructive tests (no deletes or bulk writes).
Don't run workers/ or scripts/gc-worker.mjs locally. They log into the same Steam bot account as the live Heroku worker, and a second login kicks the live one off.
Ask me before deleting files, adding dependencies, or making big refactors.
Small steps, one at a time. After each step: summarize the changed files, tell me how to test with npm run dev, then stop and wait for my "next".
Feature decisions (from me)
Remove the leaderboard feature completely. Note: the Navbar links to /leaderboards, but that page doesn't exist (it 404s). Remove: the Navbar link (components/home/Navbar.tsx), the sitemap entry (app/sitemap.ts), app/api/leaderboard/route.ts, lib/services/leaderboard.ts, and any leaderboard text on the home page. Keep MongoDB itself (login, matches and caching still use it). ("RESPONSIVE LEADERBOARD" in components/ads/AdBannerHorizontal.tsx is an ad-size name, not the feature, but rename the label.)
Later, after polish (Phase 3): new features such as comparing two player profiles side by side. Don't start these until I say so.
Order of work

Phase 0 (remove hardcoded secrets) → Phase 1A (organize files and clean up duplicates) → Phase 1B (polish) → Phase 1C (check every rule and give me a pass/fail report) → Phase 2 (security) → Phase 3 (new features). Stop at the end of each phase and wait for me.

Code quality rules (apply to every change)

Readability

Clear, descriptive names (fetchFaceitProfile, not getData2). Components in PascalCase, functions/variables in camelCase.
Keep functions short and focused on one job. Keep files under ~300 lines and split bigger ones. (components/player/DossierTabs.tsx is 1084 lines: split it into one file per tab.)
Add short comments that explain why something is done, not what the code says. Add a 1–2 line comment at the top of each API route explaining what it does.
Delete dead code, commented-out code and leftover console.logs. Use console.error only for real errors.

TypeScript

No new any. There are ~133 today; replace them with real types from types/ when touching a file.
Shared types live in types/, and zod schemas live in lib/schemas.ts (infer types with z.infer).

Structure / no duplicates

One way to do each thing. Before adding a helper, check whether one already exists. Known duplicates to merge (ask me first): lib/faceit.ts vs lib/services/faceit.ts, lib/mongodb.ts vs lib/db.ts, app/api/player-stats vs app/api/player/stats, workers/gc-worker.js vs scripts/gc-worker.mjs, and duplicate map images in public/maps/ (e.g. mirage.png, de_mirage.png and de_mirage.svg).
Unused Next.js template files to delete: public/next.svg, vercel.svg, window.svg, file.svg, globe.svg.
API routes return responses in one consistent shape (use the helpers in lib/apiResponse.ts) with correct HTTP status codes.
Never call Steam/FACEIT directly from client components. Go through our API routes/services.

Consistency and checks

Tailwind classes for styling. Reuse existing UI components in components/ui/ before making new ones.
After every step, npm run lint and npm run build must pass. Fix any errors you caused.
Refactors must not change behaviour. If behaviour has to change, tell me first.

Git

One small commit per step with a clear message, e.g. fix(seo): add Open Graph metadata (prefixes: feat / fix / refactor / perf / a11y / docs / chore / security).
Don't commit until I've tested the step and said ok.

Testing (later)

There are no tests yet. After Phase 2, suggest a few simple tests for the most important logic (steamid parsing, sharecode decoding, input validation).
Feature decisions (from me)
Remove the leaderboard feature completely. Note: the Navbar links to /leaderboards, but that page doesn't exist (it 404s). Remove: the Navbar link (components/home/Navbar.tsx), the sitemap entry (app/sitemap.ts), app/api/leaderboard/route.ts, lib/services/leaderboard.ts, and any leaderboard text on the home page. Keep MongoDB itself (login, matches and caching still use it). ("RESPONSIVE LEADERBOARD" in components/ads/AdBannerHorizontal.tsx is an ad-size name, not the feature, but rename the label.)
Later, after polish (Phase 3): new features such as comparing two player profiles side by side. Don't start these until I say so.
Order of work

Phase 0 (remove hardcoded secrets) → Phase 1A (organize files and clean up duplicates) → Phase 1B (polish) → Phase 1C (check every rule and give me a pass/fail report) → Phase 2 (security) → Phase 3 (new features). Stop at the end of each phase and wait for me.

Code quality rules (apply to every file you touch)
Readable over clever: clear names (fetchFaceitProfile, not getData2), small functions, early returns, no deep nesting.
TypeScript properly: no new any (the project has ~136 already; replace them with real types from types/ as you touch files). Type API responses.
One way to do each thing:
Database: use one MongoDB client (lib/mongodb.ts). lib/db.ts and mongoose duplicate it, so ask me before consolidating.
API responses: use the helper in lib/apiResponse.ts consistently (same { success, data, error } shape and status codes).
Validation: zod schemas live in lib/schemas.ts.
Env vars: read only through lib/env.ts (created in Phase 0).
Comments explain why, not what. Add a short header comment to each API route: what it does, its inputs, what it returns.
No leftover debug code: remove console.log (use console.error only for real errors), commented-out code and unused imports.
Consistent formatting: run npm run lint and fix warnings in files you change. Suggest adding Prettier (ask first).
Error handling: every API route returns a clear error message and correct status (400 bad input, 401 not logged in, 404 not found, 429 rate limited, 500 server error). Never leak stack traces or secrets in responses.
Commits: one logical change per commit, conventional messages (fix:, feat:, refactor:, chore:, docs:). Tell me the commit message to use; I'll commit.
File structure rules
app/: pages and API routes only, with thin route handlers that call functions in lib/services/.
components/: UI, grouped by feature (home/, player/, ui/, ads/). Shared building blocks go in components/ui/.
lib/: logic and helpers; lib/services/ for external APIs (Steam, FACEIT, Valve) and DB operations.
types/: shared TypeScript types. workers/: Heroku-only background jobs.
Known duplicates to review (ask me before merging or deleting):
lib/faceit.ts vs lib/services/faceit.ts (two FACEIT clients with two different keys)
lib/mongodb.ts vs lib/db.ts vs mongoose models in lib/models/
workers/gc-worker.js vs workers/gc-bot.js vs scripts/gc-worker.mjs vs lib/gc-bot.ts (check which one Procfile actually runs)
Overlapping API routes: api/player, api/player-profile, api/player-stats, api/player/stats, api/player/aggregate; api/faceit, api/faceit/intel, api/faceit-history; api/valve-history vs api/valve/sync-history. Find which ones the frontend actually calls and list the unused ones for me.
Unused Next.js starter files in public/: next.svg, vercel.svg, file.svg, globe.svg, window.svg (nothing references them).
At the end, add a short "Project structure" section to the README explaining each folder.
PHASE 0: Remove hardcoded secrets (do this first; it's safe and doesn't break the live site)

Replace hardcoded fallback values with process.env only:

STEAM_API_KEY: app/api/auth/me/route.ts, app/api/player-stats/route.ts, app/api/player/aggregate/route.ts
FACEIT_API_KEY: lib/faceit.ts, lib/services/faceit.ts, app/api/player-stats/route.ts, app/api/player/aggregate/route.ts
MONGODB_URI: app/api/match/route.ts, app/api/player-stats/route.ts (these contain a real password)
BETTER_AUTH_SECRET: lib/auth.ts
Ideally move the key reading into one place (e.g. lib/env.ts) that throws a clear error if a required var is missing.
Create .env.example listing every env var with placeholder values: BETTER_AUTH_SECRET, BETTER_AUTH_URL, ENCRYPTION_SECRET, FACEIT_API_KEY, MONGODB_URI, NEXT_PUBLIC_ADSENSE_CLIENT_ID, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION, NEXT_PUBLIC_SENTRY_DSN, NEXT_TELEMETRY_DISABLED, SENTRY_DSN, STEAM_API_KEY, STEAM_BOT_PASSWORD, STEAM_BOT_USERNAME, STEAM_REALM, STEAM_RETURN_URL, CRON_SECRET
Note: lib/crypto.ts reads AUTH_ENCRYPTION_KEY, but production has ENCRYPTION_SECRET. Make the code use ENCRYPTION_SECRET.
Remove package-lock.json from .gitignore (it should be committed).
PHASE 1A: Organize the files
Remove the leaderboard feature (see Feature decisions).
Find which API routes and lib files the frontend actually uses. Give me a list of unused/duplicate ones (see "Known duplicates" above) with your recommendation, then delete or merge only what I approve.
Delete the unused starter SVGs in public/.
Make sure npm run build and npm run lint pass after the cleanup.
PHASE 1B: Polish (frontend). Do these in order, one step at a time.
Content and honesty
One consistent name everywhere: "CS2BioData" (the header shows "CS2BIODATAv2.4"; the domain is cs2biotdata.me).
Fix the headline "Unmask Every PlayerinCounter-Strike 2" (missing spaces).
Remove the contradictory "FACEIT Elo Sync: Level 1–10 (1420 live)" text and any fake/placeholder stats.
Tone down marketing claims the code doesn't actually implement ("VAC Trust Engine", "sub-tick telemetry"), or show me where they're real.
SEO: in app/layout.tsx add a description, Open Graph + Twitter tags and a canonical URL; set metadataBase to https://www.cs2biotdata.me. Check app/robots.ts and app/sitemap.ts.
Responsive: home page, player page (app/player/[id]), Navbar, Dossier tabs, leaderboard tables and modals must work at 360px, 768px and 1280px widths.
Accessibility: alt text on all images, aria-labels on icon-only buttons and the search input, visible keyboard focus states, enough colour contrast on the dark theme, semantic headings/landmarks, and modals that trap focus and close with Esc.
Performance
Replace <img> with next/image where possible (configure remote domains for Steam avatars).
Lazy-load the three.js Inspect3DModal with next/dynamic (ssr: false).
Reduce "use client": 25 files use it, including both main pages. Keep client code only where it's needed.
Caching: FACEIT (lib/faceit.ts, faceit-history) and player-profile/aggregate use cache: "no-store" everywhere. Add sensible revalidate times (e.g. profiles 5–10 min, FACEIT stats 10 min). Keep auth/session routes no-store.
Loading / empty / error states for player search and the player page ("player not found", API down, private profile).
Pages: About, Privacy and Terms must have real, honest content (no leaderboard page; that feature is removed).
README: screenshots, features, tech stack, architecture (Steam/FACEIT → Next.js API routes → MongoDB), how to run locally with .env.example, and a live link.
PHASE 1C: Rule check

Go through every rule in this file (code quality, file structure, and the 10 rules: responsive, accessible, caching, performance, auth flow, JWT vs session, sessions, sanitization, rate limiting, env vars). Give me a table with ✅ / ⚠️ / ❌ for each, with file names. Fix the frontend ones; list the security ones for Phase 2.

PHASE 2: Security (backend). Only start this after I say Phase 1 is done.
Steam login is not verified: app/api/auth/steam/callback/route.ts trusts openid.claimed_id without asking Steam. Verify with openid.mode=check_authentication before accepting the login.
Session cookie is just the raw SteamID (cs2_session_steamid), so anyone can forge it. Replace it with a signed session (use Better Auth properly, or an HMAC-signed / encrypted cookie). Explain sessions vs JWT.
/admin/users is public: protect it so only my SteamID (76561198877011661) can open it.
Write routes trust the steamId from the request body (valve/sync, valve/sync-history, etc.). Use the logged-in user's SteamID from the session instead.
Validate every API route input with zod. Schemas already exist in lib/schemas.ts but only 2 routes use them.
Encrypt Steam auth codes before storing them (lib/crypto.ts exists but is unused).
Rate limiting on search, player lookup, sync and crawl routes (ask me which approach first).
Make CRON_SECRET required for the cron route (right now the route is open if the var is missing).
Afterwards, remind me to get new keys: new MongoDB password, new Steam API key, new FACEIT keys (the old ones were public on GitHub), then update Heroku Config Vars and redeploy.
PHASE 3: New features (only when I say so)
Compare profiles: enter two SteamIDs/profile URLs and see them side by side (Premier rating, FACEIT level/Elo, K/D, win rate, hours, recent form), highlighting who is better in each stat. Reuse the existing player data functions, and make the comparison page shareable via URL (e.g. /compare?a=...&b=...).
More features to be decided with me.
Final goal

A finished, honest, polished, secure project I can show people, put on my resume and explain confidently in interviews.
