# Improvement log (polish branch)

Running record of improvements made after Phases 0–3, so every change can be tested,
committed and explained. Nothing here is committed or deployed until Dev reviews it.
The live site (Heroku, `main` branch) is never touched.

Checks after every step: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`.

---

## 1. Optional `APP_URL` for a staging copy — done, not committed
- **Why:** a test copy on Heroku would send Steam logins back to the live site, get its
  login cookie rejected, and could be indexed by Google.
- **What:** `APP_URL` (defaults to https://www.cs2biotdata.me, so live is unchanged);
  host-only cookie and `noindex` + `Disallow: /` when not the live site.
- **Files:** `.env.example`, `app/layout.tsx`, `app/robots.ts`, `lib/env.ts`, `lib/session.ts`,
  `lib/site.ts`, `scripts/check-env.mjs`, `tests/site.test.ts`
- **Commit:** `feat(config): add optional APP_URL so a staging copy can run on its own address`

## 2. FACEIT dates and Elo — done, not committed
- **Why:** every match showed today's date, match ids were "1, 2, 3", per-match Elo was
  invented (±25), "Registered" was always "Jul 26, 2019".
- **What:** real `Match Id` and finish time, no invented Elo ("HS %" column instead),
  Peak Elo "—", real Registered / Last match dates, browser-side date formatting.
- **Files:** `lib/services/faceit.ts`, `lib/formatDate.ts`, `components/player/FaceitMatchTable.tsx`,
  `components/player/FaceitStatsOverview.tsx`, `components/player/FaceitTab.tsx`,
  `types/faceit-api.ts`, `types/player.ts`, `tests/faceit.test.ts`
- **Commit:** `fix(faceit): show real match dates and ids, stop inventing per-match Elo`

## 3. Small rule-check fixes — done, not committed
- **What:** `middleware.ts` → `proxy.ts` (Next.js 16 name); screen-reader label on the
  "Copy friend code" button; FACEIT table shows a grey box instead of the wrong (Dust 2)
  picture for maps without an image; "Cobblestone" name.
- **Files:** `proxy.ts` (renamed), `README.md`, `components/player/SteamTelemetryCard.tsx`,
  `lib/cs2-assets.ts`, `components/player/FaceitMatchTable.tsx`, `lib/services/faceit.ts`,
  `tests/cs2Assets.test.ts`
- **Commit:** `chore: rename middleware to proxy (Next.js 16), label friend code button, fix missing map thumbnails`

## 4. Thin route: `/api/friends` — done, not committed
- **What:** 131 → 24 lines; Steam logic moved to `lib/services/friends.ts` with tests.
  Verified the same answers on real data (Steam itself returns friends in random order).
- **Files:** `app/api/friends/route.ts`, `lib/services/friends.ts`, `tests/friends.test.ts`
- **Commit:** `refactor(api): move friends route logic into lib/services/friends.ts`

## 5. Thin route: `/api/inventory` — done, not committed
- **What:** 170 → 22 lines. Inventory tab logic moved into `lib/services/inventory.ts`
  (`fetchInventoryItems`, `toInventoryItem`, `classifyInventoryItem`); the long if/else
  category chain became a readable list per category. Same answers byte for byte on 3 profiles.
- **Note:** `fetchCS2Inventory` (player audit) and `fetchInventoryItems` (Inventory tab) use
  different category names; merging them would change the UI, so that is a later decision.
- **Files:** `app/api/inventory/route.ts`, `lib/services/inventory.ts`, `tests/inventory.test.ts`
- **Commit:** `refactor(api): move inventory tab parsing into lib/services/inventory.ts`

## 6. Thin route: `/api/player/audit` — done, not committed
- **What:** 171 → 37 lines. Cache check, live data collection and cache save moved into
  `lib/services/playerAudit.ts`; Steam level call moved to `fetchSteamLevel` in
  `lib/services/steam.ts`. Same answers on 6 queries (only difference: one friend renamed
  themselves on Steam between the two snapshots).
- **Files:** `app/api/player/audit/route.ts`, `lib/services/playerAudit.ts`, `lib/services/steam.ts`,
  `tests/playerAudit.test.ts`
- **Commit:** `refactor(api): move player audit logic into lib/services/playerAudit.ts`

## 7. README project structure — done, not committed
- **What:** lists the new service files, `site.ts`, `formatDate.ts`, the new tests and this log.
- **Files:** `README.md` (the `proxy.ts` line belongs to step 3's commit)
- **Commit:** `docs(readme): list new services, helpers and tests`

State after step 7: lint, type check, 73 tests and build all pass.

## 8. Steam bot login without a Steam Guard code — done, not committed
- **Found:** a one-time test login showed the bot account uses the Steam Guard **mobile app**.
  The Heroku worker can't type that code, which is why the bot stayed logged out.
- **What:** `npm run bot-token` (scripts/get-bot-refresh-token.mjs): Dev logs in once and types
  the phone code; the script saves a ~200-day refresh token as `STEAM_BOT_REFRESH_TOKEN` in
  `.env.local` without printing it. The worker logs in with that token (password is the fallback)
  and logs a clear message when Steam Guard blocks it. `check-env` reports the bot variables.
- **Files:** `scripts/get-bot-refresh-token.mjs`, `workers/gc-worker.js`, `package.json`,
  `.env.example`, `scripts/check-env.mjs`
- **Commit:** `feat(worker): log the Steam bot in with a refresh token instead of a Steam Guard code`

## 9. Stable Friends tab order — done, not committed (Dev chose this)
- **Why:** Steam returns friends in random order on every request, so the list reshuffled.
- **What:** banned friends first, then newest friendship first, then SteamID (`compareFriends`).
- **Files:** `lib/services/friends.ts`, `tests/friends.test.ts`
- **Commit:** `feat(friends): sort friends banned first, then newest friendship`


## 10. FACEIT tab shows only real data — done, not committed (Dev chose this)
- **Found:** besides fallback numbers (Elo 1535/1558, 60%/59.57% win rate, K/D 1.18/1.17,
  93/94 matches, 53%/54% HS, ADR 91.7, invented rating/ADR/score per match, fake W L W W L form),
  three values were the same for every player: "Clutch 46% / 20%", "UDR 6.7" and an Indian flag
  with "/ en" as the country.
- **What:** FACEIT really sends clutch rates, utility damage and country, so those now show real
  values; everything else FACEIT doesn't send shows "—". ADR is the average of the recent matches.
  Players without FACEIT get a clear "No FACEIT profile found" message. New `lib/countryFlag.ts`.
- **Files:** `lib/services/faceit.ts`, `lib/countryFlag.ts`, `types/player.ts`,
  `components/player/FaceitTab.tsx`, `components/player/FaceitStatsOverview.tsx`,
  `components/player/FaceitProfileHeader.tsx`, `components/player/FaceitMatchTable.tsx`,
  `tests/faceit.test.ts`, `tests/countryFlag.test.ts`
- **Commit:** `fix(faceit): show only real FACEIT stats, "—" when missing, real country flag`

## 11. Cleanup of unused code — done, not committed (Dev approved the list)
- **Safety first:** today's uncommitted work was saved as local branch `backup/before-cleanup`
  (restore one file: `git checkout backup/before-cleanup -- <path>`).
- **Removed:** 7 unused API routes (`/api/faceit-history`, `/api/faceit/intel`, `/api/gc-sync`,
  `/api/match`, `/api/matches`, `/api/matches/sync`, `/api/valve/sync-history` — now 404, so less
  public attack surface); 3 unused components (`MatchParserInput`, `ValveMatchesTab`,
  `ValveSyncModal`); unused services (`auto-sync`, `demoProcessor`, `matchSyncWorker`,
  `recalculate-stats`, `valve-sync`, `matchCodeDecoder`); `types/dossier.ts`; `getOfficialMapAsset`;
  the Mongoose duplicate (`lib/db.ts`, `lib/models/`); `players_database.json`, `tailwind.config.ts`
  (Tailwind v4 ignores it), `public/favicon.svg`, `public/assets/ranks/` (3.2 MB),
  `public/ranks/faceit/`; `proxy.ts` (`next.config.ts` already does the redirect);
  `NEXT_PUBLIC_APP_URL`; 17 npm packages; `.env.local.before-keys` (old, dead keys; not in git).
- **Kept on purpose:** Better Auth (Google + email sign-in planned), Steam match history (Valve
  tab, sync, crawl, tokens, cron), `lib/utils.ts`, `lib/sharecode.ts` (tested, for match features).
- **Checked:** lint, type check, 77 tests, build; every page and tab route returns 200 on the dev
  server; deleted routes return 404 on the production build.
- **Commit:** `chore: remove unused routes, components, services, assets and npm packages`

---

## Waiting for Dev (not done on purpose)

**Need a login from Dev (browser):** `atlas auth login`, `heroku login`.

**Infrastructure**
- Free MongoDB Atlas test cluster → `MONGODB_URI` in `.env.local`, then `node scripts/init-db.mjs`.
  Until then player stats, match history and Steam sign-in fail locally (the live site is fine).
- Heroku staging app (uses `APP_URL`), worker dyno must stay at 0 there.
- Steam bot account recovery (help.steampowered.com with `STEAM_BOT_USERNAME`); afterwards the
  worker needs a login method that works without Steam Guard email codes.
- Last step: new keys in Heroku Config Vars (incl. new `SESSION_SECRET`), then merge `polish`.

**Steam match history (decide together):** `valve/sync` (271 lines), `valve/crawl`,
`cron/sync-matches` are still fat routes. Left alone because the Steam match history feature
is waiting for Dev's keep/remove decision.

**Behaviour changes (Dev decides):**
- FACEIT placeholder numbers (Elo 1535, 60% win rate, K/D 1.18, "UDR 6.7", "Clutch 46%/20%",
  "91.7", "94", fake W L W W L form) → show "—" / real values.
- Stable order for the Friends tab (Steam returns friends in random order every request).
- Merge the two inventory parsers and the two friends functions.
- Make the player page a server component (faster first load, better SEO; bigger refactor).

**Planned feature (Dev decided 2026-12-21): Better Auth sign-in next to Steam sign-in**
- Steam sign-in stays our verified Steam OpenID flow (Better Auth has no Steam support).
- Better Auth adds **email + password** and **Google** sign-in (needs the MongoDB test database
  first, plus a Google OAuth client ID/secret from Dev).
- The Navbar and `/api/auth/session` will understand both kinds of login; Steam-only features
  (admin page, match sync) still need a Steam login.

**New dependency (ask first):** Prettier for consistent formatting.

**Cleanup:** done in step 11. Previously listed: unused routes (`/api/faceit-history`,
`/api/faceit/intel`, `/api/gc-sync`, `/api/match`, `/api/valve/sync-history`, `/api/matches`,
`/api/matches/sync`), unused components (`MatchParserInput`, `ValveMatchesTab`,
`ValveSyncModal`), unused lib files (`auto-sync`, `demoProcessor`, `matchSyncWorker`,
`recalculate-stats`, `valve-sync`, `matchCodeDecoder`, `lib/utils.ts`, `types/dossier.ts`,
`getOfficialMapAsset`), Mongoose duplicate (`lib/db.ts`, `lib/models/*`), the redundant
redirect in `proxy.ts` (next.config.ts already does it), leftover files (`players_database.json`,
`tailwind.config.ts`, `.env.local.before-keys`), and unused npm packages.

## Step 12: Separate test database for local work
- **Why:** `.env.local` pointed at an old, deleted MongoDB cluster, so sign-in, match history and the player cache could not work on the Mac. Using the live database for tests is against the rules.
- **What:** created a new Atlas project `cs2biodata-test` with a free M0 cluster (AWS Mumbai), a database user with a random password, and access only from Dev's own IP. `MONGODB_URI` in `.env.local` now points to it (never printed). Indexes created with `node scripts/init-db.mjs`.
- **Code change:** `scripts/init-db.mjs` no longer creates the `leaderboards` index (feature removed).
- **Checked:** player audit saves to the DB and the second lookup comes from the cache (1.9 s → 0.04 s); match history answers; a fake Steam login is refused; `db-health` stays hidden (404) for non-admins.
- **Live database untouched:** project `Dev-Database` / `cs2biodata-cluster`.
- **If your home IP changes:** Atlas → project `cs2biodata-test` → Network Access → "Add current IP".
- **Commit:** `chore(db): remove leaderboard index from init-db script`

## Note: Steam bot token (paused)
- Dev chose the **proton.me bot** (Steam Guard by email). Its username/password in `.env.local` are correct and match Heroku.
- `npm run bot-token` stopped with **RateLimitExceeded** (too many login attempts today). Retry later (wait at least 1–2 hours), using only the newest email code.
- Code side is finished: `workers/gc-worker.js` logs in with `STEAM_BOT_REFRESH_TOKEN`; the script saves it. Heroku worker stays off until the token exists.

## Step 13: Email + password sign-in (Better Auth)
- **Why:** Dev wants Better Auth sign-in next to Steam sign-in. Better Auth was installed but had no page or buttons.
- **What:**
  - `app/sign-in/page.tsx` + `components/auth/SignInForm.tsx`: one page with "Sign in with Steam", and email Sign in / Create account (noindex).
  - `lib/schemas.ts`: `EmailSignInSchema`, `EmailSignUpSchema`, shared password limits (8–128), also passed to Better Auth.
  - `lib/auth.ts`: explicit database `cs2biodata` (was the driver default `test`), password limits, 5 s DB timeout.
  - `/api/auth/session`: returns Steam users first, otherwise the Better Auth email user (`provider: "steam" | "email"`).
  - `/api/auth/signout`: signs out of both (Steam cookie + Better Auth session, also deleted in the DB).
  - Navbar: SIGN IN opens `/sign-in`; email users show their name (no player-page link, they have no SteamID).
  - Tests: `tests/authSchemas.test.ts`.
- **Checked on the test DB:** sign up → signed in; sign out → signed out; wrong password refused; sign in works; duplicate email refused; a sign-up from another website refused (Origin check); cookie is HttpOnly; password stored hashed. Test user deleted afterwards.
- **For launch:** live `BETTER_AUTH_URL` is the old herokuapp.com address → must be changed to `https://www.cs2biotdata.me`, or email sign-in on the live site fails the Origin check.
- **Commit:** `feat(auth): add email and password sign-in with Better Auth`

## UI redesign: tried and reverted (2026-12-21)
A "clean dark" redesign of the home page, Navbar and Footer was tried and fully reverted at Dev's request; the original design is kept. Only the email sign-in link in the Navbar (step 13) remains.

## Step 14: Inventory tab: accurate Steam data + compact layout (same tactical style)
- **Data bugs fixed** (`lib/services/inventory.ts`, `types/steam-api.ts`):
  - Steam now sends tag values in `localized_tag_name`; we read `name`, so every item showed "Standard Grade" and weapon "OTHER". Now reads both.
  - Rarity now uses Steam's own name ("Extraordinary", "High Grade"...) instead of guessing from the colour (medals were shown as "Covert").
  - Categories come from Steam's Type tag first: Premier medals → Medals & Coins (were "other" and sorted above skins), MP5-SD → SMGs, Souvenir charm → Charms (was "Cases"), stickers get their own category.
  - New fields: `rarity`, `quality` (StatTrak™ / Souvenir), `wear` is null for items without wear.
- **Layout** (`InventoryTab`, `InventoryItemCard`, `InventoryItemPanel`, `inventoryStyles.ts`): smaller tiles (8 per row on a laptop, 3 on phones), skin name and weapon on separate lines, wear as FN/MW/FT badge, categories wrap instead of being cut off, narrower details panel (Type, Exterior, Quality, Rarity, Tradable), rarity filter lists the rarities this inventory really has.
- Tests: `tests/inventory.test.ts` (new tag format, collectibles, charm), `tests/inventoryStyles.test.ts`.
- **Commit:** `fix(inventory): read Steam's current tag format and make the inventory grid compact`

## Step 15: Whole site 12.5% smaller on laptops and desktops
- `app/globals.css`: root font size 14px (87.5%) from 1024px width up. All Tailwind sizes are in rem, so text, spacing and widths shrink together; phones keep 16px.
- **Commit:** `style: scale the site down slightly on large screens`

## Step 16: Overview tab shows real K/D, ADR, headshot % and kills
- **Why "—":** `/api/player/stats` read `player_ranks` / `player_stats` in MongoDB, but nothing in the project writes those stats (the old writer was dead code), so every player showed "—" and "SYNCING WITH GC..." forever.
- **Now** (`lib/services/combatStats.ts`, `app/api/player/stats/route.ts`):
  - K/D, headshot %, total kills (and win rate) from Steam's lifetime CS stats (`ISteamUserStats/GetUserStatsForGame`, cached 30 min).
  - ADR = average of the player's recent FACEIT matches. Steam's damage total includes Deathmatch but its round count doesn't (gave an impossible ~225 ADR), so it isn't used.
  - Response: `{ steam: {...} | null, faceitAdr: {...} | null }`; no more 404.
- `OverviewTab`: same look; each stat shows its source; badge LOADING / LIVE / NO PUBLIC STATS; a note when Steam game details are private.
- Tests: `tests/combatStats.test.ts`.
- **Update (same step):** Overview now has two cards:
  - "Steam lifetime stats": K/D, headshot %, total kills, win rate (badge LIVE / PRIVATE).
  - "FACEIT performance" (`components/player/OverviewFaceitCard.tsx`): nickname, Elo badge, matches, win rate, K/D, headshot % (FACEIT lifetime), ADR (last matches), level, recent form (last 5).
  - `/api/player/stats` returns `{ steam, faceit }`; `toFaceitOverview()` turns FACEIT's string numbers into numbers. Shared tile: `components/player/OverviewStatTile.tsx`.
- **Update 2:** Dev asked to keep only FACEIT on the Overview: the Steam lifetime card and its Steam call (`GetUserStatsForGame`) were removed. `/api/player/stats` returns `{ faceit }`.
- **Commit:** `feat(overview): show FACEIT profile stats on the Overview tab`

## Step 17: Friends tab: clearer bans, online status, search and sort
- `lib/services/friends.ts`: each friend now has `vacBans`, `gameBans`, `daysSinceLastBan` and `status` (in-game / online / away / offline / private, from Steam's `personastate`, `gameextrainfo`, `communityvisibilitystate`) and `gameName`. Before, only one ban type was shown and the label was a fixed string ("VAC BAN (7432d ago)").
- UI (same tactical style), split into `FriendsTab.tsx`, `FriendRow.tsx`, `friendsHelpers.ts`:
  - Ban summary: banned friends (count and %), VAC, game, community.
  - Filters All / Banned / Clean / Online, search by name or SteamID, sort (banned first, newest, oldest, name).
  - Every ban type as its own badge (e.g. "GAME ×2"), "last ban 20 yr ago" instead of days.
  - Online dot on the avatar, "Friends since Jan 2024".
  - Two columns on large screens; clear messages for private lists and errors.
- Tests: `tests/friends.test.ts` (updated), `tests/friendsHelpers.test.ts`.
- **Commit:** `feat(friends): show ban details, online status, search and sort`

## Step 18: FACEIT Intel tab: correct scores, more real stats, map performance
- **Bug fixed:** FACEIT's per-match "Score" lists teams in match order, so wins showed as e.g. "W 6 / 13". `readPlayerScore()` uses "Final Score" (the player's team) to show own rounds first; falls back to the result.
- **Mislabel fixed:** the "Rating" column was FACEIT's K/R ratio (kills per round); now labelled K/R.
- **Removed placeholders:** the CSGO/CS2 switch (CSGO was never clickable) and "Peak Elo" (not in FACEIT's API, always "—").
- **New real data** (`lib/services/faceit.ts`): lifetime ADR (was an average of 30 matches), wins, current/longest win streak, entry success %, flash success %; per-match MVPs and 3K/4K/ace rounds; per-map lifetime stats from FACEIT "segments" (`readMapStats`).
- **UI** (same style): Elo with a progress bar to the next level (`getFaceitLevelProgress` in `lib/cs2-assets.ts`), "Map performance" cards (`FaceitMapStats.tsx`), match table with Map first, coloured K/D, K/R, MVPs and multi-kill badges. Overview's FACEIT ADR now uses the lifetime ADR too.
- Tests: `tests/faceit.test.ts` (score order, map stats, level progress).
- **Commit:** `feat(faceit): fix match score order, add map performance and more lifetime stats`

## Step 19: Skill Groups tab uses only FACEIT data
- Dev's decision: keep FACEIT ranking only; remove the Premier seasons card (and the Wingman/CS:GO card, also never-filled GC data).
- `SkillGroupsTab.tsx` now loads `/api/faceit` for the open player (loading, "no FACEIT profile" and error states); it stays mounted after the first visit (DossierTabs keep-alive). DossierTabs no longer calls `/api/gc/player-rank` for this tab.
- New `FaceitRankCard.tsx`: level badge, Elo, progress to next level, lifetime matches/wins/win rate, and the 10-level ladder with FACEIT's official Elo ranges (`getFaceitLevelRanges` in `lib/cs2-assets.ts`).
- `CompetitiveMapsCard.tsx` rewritten: wins / losses / played / win rate per map from FACEIT lifetime map stats (`readMapStats` now reads "Wins"). The fixed 12-map list is gone; maps come from FACEIT. Header = FACEIT lifetime wins.
- Now unused (delete only with Dev's OK): `PremierSeasonsCard.tsx`, `WingmanCsgoCard.tsx`, `FaceitLevelCard.tsx`.
- Checked: FACEIT's region/country ranking endpoint returns position 0 for tested players, so no rank position is shown.
- **Commit:** `feat(skill-groups): show FACEIT rank and per-map wins from the FACEIT API`

## Step 20: New sign-in page design (+ Google ready to switch on)
- Dev sent a reference screenshot. Same layout, in our dark/cyan style: centered card with close (X), Sign In / Create Account tabs, "Continue with Steam" and "Continue with Google", "OR USE EMAIL" divider, labelled inputs, cyan Sign In button with arrow, "Don't have an account? Sign up".
- Files: `app/sign-in/page.tsx` (own layout, no InfoPage), `components/auth/SignInForm.tsx`, new `components/auth/SocialSignInButtons.tsx` (Steam + Google icons).
- Google: `lib/auth.ts` adds Better Auth's Google provider only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set (`isGoogleSignInConfigured` in `lib/env.ts`). Until then the button is disabled with "Soon". Added to `.env.example` and `npm run check-env`.
- **Commit:** `feat(auth): redesign the sign-in page and prepare Google sign-in`

## Step 21: Steam is the only sign-in (Dev's decision, replaces step 20's email/Google card)
- `components/auth/SignInForm.tsx`: one card with close (X), "Sign in", a big "Continue with Steam" button and 3 short honest notes. Email form and Google button removed; `SocialSignInButtons.tsx` deleted (created in step 20, never committed).
- Google setup from step 20 undone (`lib/auth.ts`, `lib/env.ts`, `.env.example`, `check-env`). Google Cloud project `cs2biodata-518407` exists but is not used (no keys needed).
- Still in the code (waiting for Dev's OK to delete): Better Auth (`lib/auth.ts`, `lib/auth-client.ts`, `app/api/auth/[...all]/route.ts`, the email part of `session`/`signout` routes, email schemas + `tests/authSchemas.test.ts`, the `better-auth` package). Its API route still accepts email sign-ups even though no page links to it.
- **Commit:** `feat(auth): make Steam the only sign-in option`

## Step 22: shadcn Dialog: sign-in opens as a popup
- Dev asked for a good-looking shadcn component; chose the Dialog for sign-in, in our cyan dark style.
- New `components/ui/dialog.tsx`: the shadcn Dialog code, copied into the project (shadcn's way), on `@radix-ui/react-dialog` (already installed, **no new package**) and the existing `cn()` in `lib/utils.ts`. Restyled: dark card, cyan accent, mono title. Open animation in `app/globals.css` (off with reduced motion).
- New `components/auth/SignInDialog.tsx`: Navbar "SIGN IN" is now a button that opens the popup over the current page. Esc / outside click / X close it; focus stays inside and returns to the button.
- `SignInForm.tsx` split: `SteamSignInPanel` (button + notes) is shared by the popup and the `/sign-in` page (kept for direct links).
- **Commit:** `feat(ui): add shadcn Dialog and open Steam sign-in as a popup`

## Step 23: "Open a profile without signing in" box in the sign-in popup
- Dev asked to "type with Steam user and id" in sign-in. A Steam username+password form on our site is not possible/safe (Steam only allows login on its own page; copying it looks like phishing). Dev chose a profile lookup box instead.
- New `components/auth/ProfileLookupForm.tsx`: type a Steam username, SteamID64 or profile URL → opens `/player/<input>` (same as the search bar). It does **not** sign in, because typing an ID doesn't prove ownership. Shown under an "OR" divider in `SteamSignInPanel` (popup and /sign-in page).
- Note: the running dev server didn't pick up new spacing classes (mt-7/my-7) until restart; the production build has them.
- **Commit:** `feat(auth): let visitors open a profile by username or SteamID from the sign-in popup`

## Step 24: Email sign-in system (Better Auth) removed (Dev approved)
- Deleted: `lib/auth.ts`, `lib/auth-client.ts`, `app/api/auth/[...all]/route.ts`, `tests/authSchemas.test.ts`; npm package `better-auth` uninstalled.
- `app/api/auth/session/route.ts` and `signout/route.ts`: Steam cookie only. `SessionUser` = `{ steamId, personaName, avatar? }` (types/api.ts); Navbar always links the user chip to their profile.
- Removed email/password schemas (`lib/schemas.ts`), `BETTER_AUTH_*` from `lib/env.ts` and `.env.example`.
- Checked on a production server: session → signed out, old `/api/auth/sign-up/email` → 404, sign-out → 303, Steam login → 307 to Steam. 101 tests (4 email-schema tests removed).
- **Launch note:** `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` on Heroku are no longer needed (can be removed). The test DB may contain Better Auth collections (`user`, `session`, `account`, `verification`) from step 13: unused, safe to drop later.
- **Commit:** `refactor(auth): remove email sign-in (Better Auth); Steam is the only sign-in`

## Step 25: Valve Matches tab and Valve sync banner hidden (not deleted)
- New `lib/features.ts` with `SHOW_VALVE_MATCHES = false`. When false: the "Valve Matches" tab is filtered out of `DossierTabs.tsx`, and `ValveAuthBanner` ("Official Valve CS2 Telemetry Sync") is not rendered on `app/player/[id]/page.tsx`.
- All Valve code and API routes stay; set the flag to `true` to show both again (e.g. after the Steam bot token is set up).
- **Commit:** `feat(player): hide Valve match history behind a feature flag`

## Step 26: Player header: real status, real ban record, no fake/duplicate values
- **Online status was fake:** the dot read `personaState`, which the profile lookup never sent, so everyone looked offline. `lib/services/steam.ts` now adds `status` (reuses `friendStatus` from the Friends tab) and `gameName`. The header shows a coloured dot + "Online" / "In game: X" / "Away" / "Offline" / "Private".
- **Ban badge bug:** the header read `numberOfVACBans`, but the service sends `numberOfVacBans`, and economy (trade) bans and ban age were ignored. New "BAN RECORD" badge: "NO BANS", or e.g. "1 VAC · 2 GAME" + "last ban 20 yr ago" (`banSummary` in `HeroRankBadges.tsx`, tested in `tests/heroBans.test.ts`).
- **Premier badge** only shows when there is a rating (it said "UNRANKED" for everyone because the Steam bot is off). FACEIT badge says "NO ACCOUNT" instead of "UNRANKED" when there's no FACEIT profile.
- **Profile info card:** XP level and commendations (Steam bot data, always "—" and "0 0 0") hidden until real data exists; duplicate Steam level circle removed.
- Removed the duplicate "Member since" badge (Registered is in the card; age is the YRS pill). "Steam.io Data" button renamed "Raw data" (it opens the raw JSON).
- Layout: identity | profile info | badges in one row from 1280px (was a second row until 1536px, leaving empty space).
- **Commit:** `feat(player): show real online status and ban record in the player header`

## Note (2026-12-21): Steam bot refresh token created
- Dev ran `npm run bot-token`; `STEAM_BOT_REFRESH_TOKEN` is in `.env.local` (valid until 2027-07-20). One-off login test succeeded without a Steam Guard code.
- Still TODO at launch: set it on Heroku (`heroku config:set STEAM_BOT_REFRESH_TOKEN=... -a cs2biodata-api`, done by Dev) and scale `worker=1` after the merge. Not before: the live worker runs `main`, which may not read the token yet.

## Step 27: header + Overview redesign: tried and reverted (2026-12-21)
- Dev asked to go back to the previous design, so nothing from step 27 is in the code (last commit `3513c1d` = step 26 look).
- The work is kept in a git stash named "step 27: header + Overview design upgrade (reverted at Dev's request)". Bring it back with `git stash pop`, or throw it away with `git stash drop`.
- What it contained: bigger header with 4 big stat tiles, a font-ui sans font, an Overview with FACEIT hero + recent matches + top maps + account standing (no extra request), a trust-score fix for game bans, a vanity-name fix, and the Steam bot toolbar hidden with SHOW_VALVE_MATCHES.

## Note (2026-12-21 14:42 IST): 3 settings added to the LIVE Heroku app (releases v127-v129)
- Added `SESSION_SECRET` (new random, 64 chars), `CRON_SECRET` (new random, 43 chars) and `STEAM_BOT_REFRESH_TOKEN` (same as `.env.local`) to `cs2biodata-api`. Values were never printed.
- The live code (v120 = main `ee9ab9a`) ignores all three, so visitors see no change; web restarted once (a few seconds). Live pages and APIs checked: all 200.
- Worker is still off (scale to 1 only after the code is merged AND the Premier fix is done).
- Rollback target if a deploy goes wrong: `heroku rollback v129 -a cs2biodata-api` (old code + all these settings). Do NOT roll back to v120 (old dead Steam key).
- Still not on live: the new code itself (polish is not merged), and the bot's Premier bug is not fixed yet.

## Step 28: GC bot fixed (Premier, commendations, level) + reconnect bug
- **Bug:** the worker looked for Premier in rank types 6 and 2, but the GC sends Premier as **type 11** (rank_id = CS Rating) and Wingman as type 7 (found by asking the bot for Dev's real profile: 21,069 rating, 56 wins). So it saved nothing and every player showed "UNRANKED". The type comment in `types/gc.ts` had the same wrong ids.
- **New `workers/gcProfile.js`** (pure, tested in `tests/gcProfile.test.ts` with the real GC numbers): `readPremier`, `readWingman`, `readCommendations`, `buildRankRecord`. Also saves commendations (friendly/teaching/leader), CS2 player level, Wingman wins, and records players with no Premier rating (before: skipped).
- **`workers/gc-worker.js` rewritten (213 -> ~150 lines):** one database connection and one match poller for the whole run (each GC reconnect used to open another of both); a friend whose profile is requested before the GC session is ready is queued instead of silently skipped; the premier "dossiers" duplicate write is gone.
- `types/gc.ts` and `lib/services/playerRanks.ts` use type 11 and the new fields.
- **Verified end to end** with a one-off script against the TEST database only: bot login -> GC profile -> record -> `/api/gc/player-rank` -> player page shows Premier 21,069, XP level 5, commendations. The worker itself was not run.
- **Commit:** `fix(gc-bot): read Premier from rank type 11, save commendations and level, stop duplicate connections`

## Step 29: staging deploy + a sign-in bug it caught
- Pushed `polish` to the staging app `your-app-name` (never the live app). Settings: Steam/FACEIT keys, TEST database, new SESSION_SECRET/CRON_SECRET, APP_URL. No bot settings, no worker. robots.txt blocks search engines. Needed `0.0.0.0/0` on the Atlas TEST project (TEMPORARY: delete it after testing).
- Staging results: home, About, Sign-in, player page, Compare, FACEIT, friends, inventory all 200; the bot's Premier 21,069, XP level 5 and commendations come from the database and show in the header.
- **Bug caught only on Heroku:** the Steam sign-in sent Steam `https://localhost:<port>` as the return address. Behind Heroku's router, Next.js sees the dyno's own address (`localhost:<port>`), so `getAppBaseUrl(req.nextUrl)` thought it was local development. The old live code avoided it by reading the Host header. It would have broken sign-in on the live site after the merge.
- **Fix:** `getAppBaseUrl(hostHeader)` in `lib/site.ts` now uses the Host header the browser sent; login, callback and signout pass `req.headers.get("host")`. Test added for the Heroku case (111 tests pass).
- **Commit:** `fix(auth): use the Host header to detect local dev, not Heroku's internal address`

## Step 30: removed 3 unused cards
Deleted `PremierSeasonsCard.tsx`, `WingmanCsgoCard.tsx`, `FaceitLevelCard.tsx` (nothing imported them since the FACEIT-only Skill Groups tab). Dev approved. tsc, lint, tests and build pass.
Commit: `chore: remove three unused player cards`

## LAUNCH (2026-12-21 ~15:27 IST)
- Deployed `polish` (808ad9e) straight to the live Heroku app `cs2biodata-api` with `git push live polish:main` (Heroku release v131). GitHub `main` is NOT merged yet: Dev merges the polish pull request so the repo matches live.
- Live smoke test: all pages/APIs 200, robots allows indexing, Steam login returns to www.cs2biotdata.me, forged callback rejected (auth_failed), old db-health route 404, no errors in logs.
- Worker turned on (`heroku ps:scale worker=1`): bot logged on to Steam and connected to the Game Coordinator.
- Rollback: `heroku rollback v130 -a cs2biodata-api` (v130 = old code + all current settings). Not v120.
- Todo after launch: Dev merges polish -> main on GitHub; remove unused BETTER_AUTH_* from live; add a friend-and-check of the bot (add the bot, wait ~10s, reload the player page); rotate old keys that were public on GitHub.

## Step 31: bot also syncs players who were already friends
- **Gap:** the worker read a profile only when someone BECAME a friend. Players already in its friend list (like Dev) never triggered it, so their data stayed stale (live showed an old Sept record).
- **Fix** (`workers/gc-worker.js`): `syncFriend()` (read profile, unfriend after 8 s) is now used for both new friends and, on every GC connect, `syncExistingFriends()` for everyone already in the list. A `syncing` set stops the same player being synced twice at once.
- Verified on the live worker logs after the deploy (the worker can't run locally: it would kick the live bot off Steam).
- **Commit:** `fix(gc-bot): sync players who were already friends when the worker starts`

## Step 32: unused-file audit + browser error reporting fixed
- **Audit:** checked every tracked file against the code. Kept (Dev's choice): map and rank images. Everything else is in use. Nothing is missing: every image path the code builds (FACEIT 1-10, skill groups 1-18, map thumbnails) exists in `public/`, and every npm package is imported. `.vendor/adm-zip` stays: it is a safe stub that steam-user needs (replaces a vulnerable zip library).
- **Still unused, kept for now:** `components/player/PremierRatingBanner.tsx`, duplicate map images, 20 unused rank/logo SVGs (Dev decides later).
- **Sentry in the browser never worked:** `sentry.client.config.ts` is not loaded by Next.js 16. Renamed to `instrumentation-client.ts` (the Next.js 16 file), traces 10% of page loads, and times page navigations. Also the CSP only allowed US Sentry addresses but this account is in the EU (`ingest.de.sentry.io`), so the browser would have blocked the reports: added it to `next.config.ts`.
- Checks: tsc, lint, build, 111 tests pass; production build serves the Sentry code and a CSP that allows the EU address.
- **Commit:** `fix(sentry): load browser error reporting and allow the EU Sentry address`
