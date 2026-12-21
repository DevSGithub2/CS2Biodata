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
| Valve Matches | Not improved yet |
| Player header (hero) | Not improved yet |

## Waiting for Dev
1. **Test and commit** each step. Commit messages are in `docs/IMPROVEMENT_LOG.md` under each step.
2. **Delete the now-unused files?** `components/player/PremierSeasonsCard.tsx`, `WingmanCsgoCard.tsx`, `FaceitLevelCard.tsx` (unused after step 19).
3. **Google sign-in:** Dev creates a Google OAuth client and puts `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`.
   - Redirect URIs: `http://localhost:3000/api/auth/callback/google` and `https://www.cs2biotdata.me/api/auth/callback/google`.
4. **Steam bot token:** run `npm run bot-token` again (it was rate-limited by Steam) and enter the newest email code. The bot account uses email Steam Guard.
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
   - `BETTER_AUTH_URL=https://www.cs2biotdata.me` (currently the herokuapp URL)
   - Google keys, if added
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
