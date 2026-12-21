# CS2BioData

A free Counter-Strike 2 player lookup. Paste a SteamID64, vanity name or Steam profile link and see the player's Steam profile, ban status, Premier rating, FACEIT stats, inventory and friends on one page.

**Live site:** https://www.cs2biotdata.me

| Desktop | Mobile |
| --- | --- |
| ![CS2BioData home page on desktop](docs/screenshots/home-desktop.png) | ![CS2BioData home page on mobile](docs/screenshots/home-mobile.png) |

## Features

- **Search by anything Steam accepts**: SteamID64, vanity name or full profile URL. The input is resolved to a SteamID64 on the server.
- **Steam profile**: name, avatar, Steam level, account age, country and a CS2 friend code.
- **Ban check**: VAC and game bans for the player, plus a ban check for each person on their friends list.
- **Premier rating and skill groups** from Valve's Game Coordinator, read by a background Steam bot.
- **FACEIT**: level, Elo, lifetime stats and recent matches.
- **Compare two players** side by side (Premier, FACEIT, K/D, win rate, hours, recent form), with the better value marked in each row and a shareable `/compare?a=…&b=…` link.
- **Inventory**: CS2 items with rarity filters, Steam Community Market price estimates and an item inspect view.
- **Sign in with Steam** (OpenID, verified with Steam). A popup from the Navbar, or the /sign-in page. Steam is the only sign-in; you type your Steam password on Steam's own page, never here.
- **Clear states**: loading, "player not found", "Steam is down" (with retry) and a private-profile notice.
- **Responsive and accessible**: tested at 360 / 768 / 1280 px, keyboard focus styles, labelled controls, and a focus-trapped modal that closes with Esc.

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling | Tailwind CSS v4, Radix UI (dialog), lucide-react icons, framer-motion |
| Data | MongoDB (official driver; mongoose for a few models), zod for validation |
| External APIs | Steam Web API, Steam Community, FACEIT Data API v4, Valve Game Coordinator (`steam-user` + `globaloffensive`) |
| Auth | Steam OpenID sign-in |
| Testing | Vitest (unit tests in `tests/`) |
| Monitoring | Sentry |
| Hosting | Heroku (website + API as a web dyno, Game Coordinator worker as a worker dyno), MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>(React pages)"] --> Next["Next.js on Heroku (web dyno)<br/>pages + API routes"]
    Next --> Steam["Steam Web API<br/>& Steam Community"]
    Next --> Faceit["FACEIT Data API"]
    Next <--> DB[("MongoDB Atlas")]
    Worker["GC worker on Heroku (worker dyno)<br/>(workers/gc-worker.js)"] --> GC["Valve Game Coordinator"]
    Worker --> DB
```

The browser never calls Steam or FACEIT directly. API keys stay on the server, and every request goes through the app's own API routes.

**What happens when you look up a player** (`/player/[id]` → `GET /api/player/audit`):

1. The search text is resolved to a SteamID64 (vanity names go through Steam's `ResolveVanityURL`).
2. If MongoDB has a fresh copy (under 5 minutes old), it is returned straight away.
3. Otherwise the route fetches the Steam profile, bans, level, FACEIT stats, friends and inventory **in parallel**. It returns `404` if Steam has no such player and `502` if Steam is down.
4. The combined result is saved to MongoDB and sent to the page.
5. The page then asks `/api/gc/player-rank` for the Premier rating that the GC worker saved.

External API calls use Next.js fetch caching (`revalidate` of 5–10 minutes for Steam data) to stay within rate limits. Sign-in and session routes are never cached.

## Run it locally

**Requirements:** Node.js 20.9 or newer, a [Steam Web API key](https://steamcommunity.com/dev/apikey), a [FACEIT API key](https://developers.faceit.com/) and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works).

```bash
git clone https://github.com/DevSGithub2/CS2Biodata.git
cd CS2Biodata
npm install
cp .env.example .env.local   # then fill in your own keys
npm run check-env            # shows which variables are still missing
npm run dev                  # http://localhost:3000
```

Every environment variable is listed in [`.env.example`](.env.example), grouped by where it is needed. Variables are read through [`lib/env.ts`](lib/env.ts), which gives a clear error naming any variable that is missing. `npm run build` works without any keys.

`SESSION_SECRET` signs the login cookie: any long random string works (`openssl rand -base64 32`). If you point your local copy at a database that production also uses, `ENCRYPTION_SECRET` must match production, otherwise stored match codes can't be decrypted.

> **Don't run `workers/gc-worker.js` locally with the production bot account.** Steam allows one session per account, so a local login disconnects the live worker. Use a separate Steam account if you want to try it.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests once (`npm run test:watch` re-runs them on every save) |
| `npm run check-env` | List set and missing environment variables (never prints values) |

## Project structure

```
app/                   Pages and API routes (Next.js App Router)
  page.tsx             Home page with the search bar
  player/[id]/         Player profile page and its SEO metadata
  compare/             Side-by-side compare page (/compare?a=…&b=…) and its loading screen
  admin/users/         Owner-only user list (checked against the admin SteamID)
  about/ privacy/ terms/
  sitemap.ts robots.ts SEO files; opengraph-image.tsx draws the share image
  api/                 Thin route handlers; the real work lives in lib/services
    player/audit/      Main player lookup (Steam + FACEIT + inventory + friends)
    compare/           Two players' stats plus who wins each row
    gc/player-rank/    Premier rating saved by the GC worker
    auth/              Steam sign-in (verified with Steam), session and sign-out
    valve/             Match-history sync and the owner-only sync status
    cron/              Scheduled match sync (needs CRON_SECRET)
    faceit/ friends/ inventory/ ...
components/            React components, grouped by feature
  home/                Navbar, Footer, search bar, home page widgets
  player/              Player page: header, one file per tab, inspect modal, loading/error states
  compare/             Compare form, player cards, stat table and messages
  ui/                  Shared building blocks (logo, background grid, Steam avatar, fallback image)
lib/                   Logic shared by pages and API routes
  services/            Calls to Steam, FACEIT and Valve, plus database operations
                       (e.g. playerAudit.ts builds the player page, friends.ts and inventory.ts the tabs)
  env.ts               The one place environment variables are read
  site.ts              Site name and address (APP_URL lets a staging copy use its own address)
  formatDate.ts        Match date formatting in the visitor's own time zone
  mongodb.ts           Shared MongoDB connection (retries after a failed connect)
  schemas.ts           zod validation schemas for every API input
  apiResponse.ts       Standard API responses ({ success, data | error }) and the safe error handler
  fetchApi.ts          Browser helper that reads those responses
  session.ts           HMAC-signed login cookie
  rateLimit.ts         Per-IP rate limits (MongoDB, with an in-memory fallback)
  compareStats.ts      Pure "who is better" logic for the compare table
types/                 Shared TypeScript types
workers/               Heroku background worker for Valve's Game Coordinator (gc-worker.js) and its
                       tested profile reader (gcProfile.js: Premier = rank type 11, commendations, level)
scripts/               Env check, database index setup and a match-history poller
public/                Static files: map images, rank and FACEIT badges, icons
docs/screenshots/      Images used in this README
docs/IMPROVEMENT_LOG.md  What was improved after Phases 0–3, and why
tests/                 Unit tests (SteamID parsing, share codes, zod schemas, session cookie, compare logic,
                       FACEIT/friends/inventory/player services, site address)
instrumentation.ts     Loads Sentry error monitoring on the server
Procfile               Tells Heroku to run the web dyno and the worker dyno
```

## Disclaimer

CS2BioData is an independent personal project. It is not affiliated with, endorsed by or sponsored by Valve Corporation or FACEIT. Counter-Strike and Steam are trademarks of Valve Corporation.
