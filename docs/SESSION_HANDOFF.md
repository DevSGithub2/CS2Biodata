# Session handoff (read this first in a new chat)

Last updated: 2026-12-21. Written so a new Claude session can continue exactly where we stopped.
Details of every change are in `docs/IMPROVEMENT_LOG.md` (steps 1–19). This file is the short summary.

## How to start a new chat
Say: *"Read CLAUDE.md, docs/SESSION_HANDOFF.md and docs/IMPROVEMENT_LOG.md, then continue."*

## Ground rules (from Dev)
- Work only on branch `polish`. Never push to `main`. Dev reviews and merges.
- Dev commits after testing each step. Claude only suggests the commit message.
- The live site (https://www.cs2biotdata.me, Heroku app `cs2biodata-api`) stays untouched until the final launch.
- Secrets only in `.env.local` (git-ignored) and Heroku Config Vars. Never print or commit them.
- Don't run `workers/` or the GC bot locally (it would kick the live bot off).
- Local work uses the **test** MongoDB (Atlas project `cs2biodata-test`). The `Dev-Database` / `cs2biodata-cluster` project is the **live** DB: never touch it.
- **Keep the original UI style** (dark, cyan, monospace "tactical" look). A full "clean dark" redesign was tried and rejected. Improve inside the current style only.
- Don't remove features or delete files without Dev's OK.
- After each step, explain simply: what was wrong, what changed, how to test, the commit message, and one interview question.

## Current state
- Everything from steps 1–19 is done but **NOT committed yet** (uncommitted changes on `polish`).
- Type check, lint, build and **105 Vitest tests** pass.
- Local backup of the pre-cleanup work: branch `backup/before-cleanup` (local only).

### Player page tabs: done so far
| Tab | Status |
|---|---|
| Inventory | Real wear, rarity and categories from Steam tags; compact grid (step 14) |
| Whole site | 12.5% smaller on screens ≥1024px (step 15) |
| Overview | Trust score + **FACEIT Performance only** (Steam lifetime card removed by Dev's choice) (step 16) |
| Friends | All ban types, online status, ban summary, filters, search, sort (step 17) |
| FACEIT Intel | Correct score order, K/R label, lifetime ADR/wins/streaks/entry/flash, map performance cards, MVP and multi-kill highlights, Elo progress (step 18) |
| Skill Groups | **FACEIT only**: rank card + level ladder, per-map wins/losses from FACEIT; Premier and Wingman cards removed (step 19) |
| Sign-in | **Steam only**; popup (shadcn Dialog) + 'open a profile' box; Better Auth removed (steps 21–24) |
| Valve Matches + sync banner | **Hidden** via `SHOW_VALVE_MATCHES` in lib/features.ts (step 25) |
| Player header | Real status, ban record, no fake values, one-row layout (step 26) |

## Waiting for Dev
1. **Test and commit** each step. Commit messages are in `docs/IMPROVEMENT_LOG.md` under each step.
2. **Delete the now-unused files?** `components/player/PremierSeasonsCard.tsx`, `WingmanCsgoCard.tsx`, `FaceitLevelCard.tsx` (unused after step 19).
3. Sign-in is Steam only; Better Auth fully removed (step 24).
4. **Steam bot token:** DONE (in .env.local, valid to 2027-07-20, login tested). Set it on Heroku + worker=1 at launch.
5. Next screenshots / requests for other parts (Valve Matches tab, player header, home page…).

## Still to do (Claude)
- Improve remaining tabs when Dev asks (Valve Matches, player header).
- Thin the remaining fat routes (valve, cron).
- Clearer Steam error messages.
- Prettier (ask first: it's a new dependency).
- README update and an interview cheat sheet.
- Final rule check against CLAUDE.md.

## Final launch checklist (last, only when Dev says so)
1. Optional: test on the staging Heroku app `your-app-name`.
2. On live Heroku `cs2biodata-api`, add or fix the Config Vars:
   - `SESSION_SECRET`
   - `CRON_SECRET`
   - `STEAM_BOT_REFRESH_TOKEN`
   - Remove the unused `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`
   - DONE 2026-12-21: SESSION_SECRET, CRON_SECRET, STEAM_BOT_REFRESH_TOKEN are already on live Heroku (v127-v129)
3. Make sure there is no `APP_URL` var on live.
4. Dev merges `polish` → `main`, then deploys.
5. Scale the worker back to 1 (it's 0 now): `heroku ps:scale worker=1 -a cs2biodata-api`.
6. Rotate any keys that were ever public.

## Useful facts
- FACEIT level min Elo: 1:0, 2:501, 3:751, 4:901, 5:1051, 6:1201, 7:1351, 8:1531, 9:1751, 10:2001.
- FACEIT region/country ranking endpoint returns position 0 for tested players, so it isn't shown.
- Steam inventory tags: the readable value is in `localized_tag_name` (older field: `name`).
- Test players: Dev `76561198877011661` (FACEIT DevvvS, level 7); `76561198034202275` (level 10, private Steam game details).
- API routes take `steamId64=` (FACEIT route also accepts `steamId=`).

## Launch state (2026-12-21, after step 29)
- `polish` is pushed to GitHub and deployed to staging `your-app-name` (release v5). Staging passed every page/API check; real Steam sign-in on staging is for Dev to try.
- Live `cs2biodata-api` is still the old code (main `ee9ab9a`), worker off. Settings already on live: SESSION_SECRET, CRON_SECRET, STEAM_BOT_REFRESH_TOKEN.
- TEMP: Atlas TEST project has `0.0.0.0/0` for staging. Delete it after testing (keep Dev's own IP row).
- Launch order (Dev does the merge): merge `polish` into `main` -> deploy `main` to `cs2biodata-api` (check the Deploy tab for auto-deploy, else `git push heroku main`) -> smoke test -> `heroku ps:scale worker=1 -a cs2biodata-api` -> remove unused BETTER_AUTH_* vars.
- LIVE since 2026-12-21 (release v131; latest v134 = Sentry fix), worker on, BETTER_AUTH_* removed from live. Undo: `heroku rollback v133 -a cs2biodata-api` undoes only the Sentry fix; `v130` = pre-polish code with current settings. NOT v120 (dead Steam key).
- 2026-12-21: PR #1 merged `polish` into `main` (merge commit 606027c). GitHub main == polish == live code. `polish` branch kept.
- 2026-12-21 16:10: FACEIT key rotated (same app, new key) in Heroku (v135) and .env.local; old leaked key deleted in FACEIT and verified dead. Live Mongo password was already not in git history. Steam API key was replaced earlier. All leaked secrets are now dead.
