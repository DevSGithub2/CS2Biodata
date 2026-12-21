# CS2BioData: interview cheat sheet

## 30-second pitch
CS2BioData is a Counter-Strike 2 player lookup site. You paste a Steam ID, vanity name or profile link and get the Steam profile, bans, Premier rating, FACEIT level and Elo, inventory, friends, and a side-by-side compare page. Next.js + TypeScript on Heroku, MongoDB Atlas, Steam and FACEIT APIs, plus a worker that reads Valve's Game Coordinator.

## How it works (draw this)
Browser -> Next.js API routes (keys stay on the server) -> Steam Web API / FACEIT API -> MongoDB cache (fresh for 5 min) -> page.
Premier rating is not in any public API. A **bot account** on a Heroku worker accepts a friend request, asks Valve's Game Coordinator for that player's profile, saves it to MongoDB (`player_ranks`), then unfriends. The player page reads it from there.

## Things I fixed and can explain
| Topic | What was wrong | What I did |
|---|---|---|
| Secrets | API keys and DB password hardcoded in code, public on GitHub | Moved to env vars (`lib/env.ts`), rotate keys, `.env.local` git-ignored |
| Steam login | Trusted the claimed SteamID without asking Steam | Verify with `check_authentication`, so a forged login is rejected |
| Session | Cookie was the raw SteamID, so anyone could forge it | HMAC-signed cookie (`lib/session.ts`); tampered cookie = logged out |
| Bot Premier bug | Worker looked for rank type 6/2, Valve sends **11** | Read real data from the bot, fixed it, added tests with the real numbers |
| Reconnect bug | Each GC reconnect opened a new DB connection and timer | Create both once |
| Heroku-only bug | Steam login sent `localhost:<port>` as return address: behind Heroku's router Next.js sees the dyno's own address | Use the browser's `Host` header (`lib/site.ts`), found by testing on a staging app |
| Auth cleanup | Better Auth + email + Google were half-built | Removed; Steam-only, one session system |

## Safe-release story (good to tell)
Never edited the live site while building. Worked on a `polish` branch, tested a copy on a separate Heroku staging app with a separate test database, then merged. Rollback = `heroku rollback`.

## Likely questions, short answers
- **Sessions vs JWT?** Both are "proof you're logged in". A JWT carries the data and is verified by signature; a server session stores data on the server and the cookie is just an id. My cookie is signed with HMAC (JWT-like): the server can tell if it was tampered with.
- **Why verify Steam's OpenID response?** The callback URL is public; anyone could call it with someone else's ID. Asking Steam to confirm (`check_authentication`) proves Steam really issued it.
- **Why cache in MongoDB?** Steam and FACEIT rate-limit; caching makes repeat lookups fast and cheap.
- **Why not call Steam from the browser?** It would expose the API key, and Steam blocks cross-origin calls.
- **Why a separate worker dyno?** The bot holds a long-lived connection; web dynos restart and scale on requests.
- **Why can't Premier come from the public API?** It only exists in the Game Coordinator, which needs a logged-in account that is friends with the player.
- **How do you handle failure?** Clear states: loading, not found (404), Steam down (502 + retry), private profile.
- **Rate limiting?** Per-IP limits in MongoDB with an in-memory fallback (`lib/rateLimit.ts`).
- **What would you do with another week?** Delete the old duplicate files, more tests for the API routes, a nicer Overview, rotate keys and set alerts.
- **Tests?** Vitest, 111 tests: SteamID parsing, share codes, zod schemas, session cookie, compare logic, GC profile reader (real GC numbers), site address.

## Honest limits (say these before they ask)
- Premier shows only for players who added the bot (Valve limits who can read it).
- Valve match history tab is built but hidden behind a flag until the worker is proven.
- I built this with AI help and I can explain every part above.
