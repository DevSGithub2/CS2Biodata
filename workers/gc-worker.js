// Heroku worker: the Steam "GC bot". Players add the bot as a friend; it reads their CS2 profile
// from the Game Coordinator (GC), saves Premier rating, commendations and level to MongoDB
// (player_ranks), then unfriends them. It also looks up Valve match share codes.
// Reads MONGODB_URI and STEAM_BOT_REFRESH_TOKEN (or STEAM_BOT_USERNAME + STEAM_BOT_PASSWORD).
require("dotenv").config({ path: ".env.local" });
require("dotenv").config();
const { MongoClient } = require("mongodb");
const SteamUser = require("steam-user");
const GlobalOffensive = require("globaloffensive");
const { decodeMatchShareCode } = require("csgo-sharecode");
const { accountIdToSteamId64, buildRankRecord } = require("./gcProfile");

const uri = process.env.MONGODB_URI;
const accountName = process.env.STEAM_BOT_USERNAME;
const password = process.env.STEAM_BOT_PASSWORD;
// The bot account uses Steam Guard, which a server can't answer. A refresh token
// (made once with `npm run bot-token`, valid ~200 days) logs in without a code; password is the fallback.
const refreshToken = process.env.STEAM_BOT_REFRESH_TOKEN;

const UNFRIEND_AFTER_MS = 8000;
const MATCH_POLL_INTERVAL_MS = 15000;

if (!uri || !(refreshToken || (accountName && password))) {
  console.log("[GC Worker] Bot credentials or MONGODB_URI missing. Worker idling in polling mode.");
  setInterval(() => {}, 1000 * 60);
  return;
}

const client = new SteamUser();
const csgo = new GlobalOffensive(client);

// The database connection and the match poller are created once. The GC can disconnect and
// reconnect many times; without these guards every reconnect opened another connection and timer.
let dbPromise = null;
let matchPollerStarted = false;
// Friends whose profile could not be requested yet because the GC session was not ready.
const waitingForGc = new Set();
// Friends being synced right now, so the same player is never synced twice at once.
const syncing = new Set();

function getDb() {
  dbPromise ??= new MongoClient(uri).connect().then((mongo) => mongo.db("cs2biodata"));
  // A failed connection must not be remembered forever, or the bot could never save again.
  dbPromise.catch(() => { dbPromise = null; });
  return dbPromise;
}

client.on("error", (err) => {
  console.error("[GC Worker] Steam error:", err.message);
});

client.on("steamGuard", () => {
  // The bot can't type a Steam Guard code, so it only logs the request.
  console.error("[GC Worker] Steam Guard code required. Set STEAM_BOT_REFRESH_TOKEN (run `npm run bot-token` locally).");
});

client.logOn(refreshToken ? { refreshToken } : { accountName, password });

client.on("loggedOn", () => {
  console.log("[GC Worker] Steam Bot logged on successfully");
  client.setPersona(SteamUser.EPersonaState.Online);
  client.gamesPlayed([730]);
});

function acceptInvite(steamId) {
  client.addFriend(steamId, (err) => {
    if (err) console.error(`[GC Worker] Failed to accept ${steamId}:`, err.message);
  });
}

// Invites sent while the bot was offline only show up in the friends list.
function sweepPendingInvites() {
  if (!client.myFriends) return;
  for (const [steamId, relationship] of Object.entries(client.myFriends)) {
    if (relationship === SteamUser.EFriendRelationship.RequestRecipient) acceptInvite(steamId);
  }
}

client.on("friendsList", sweepPendingInvites);

async function saveProfile(steamId64, profile) {
  if (!profile) return;
  try {
    const record = buildRankRecord(steamId64, profile);
    const db = await getDb();
    await db.collection("player_ranks").updateOne({ steamId64 }, { $set: record }, { upsert: true });
    console.log(`[GC Worker] Saved profile for ${steamId64}: Premier ${record.premierRating}, ${record.premierWins} wins`);
  } catch (err) {
    console.error(`[GC Worker] Failed saving profile data for ${steamId64}:`, err.message);
  }
}

function requestProfile(steamId64) {
  try {
    csgo.requestPlayersProfile(steamId64, (profile) => saveProfile(steamId64, profile));
  } catch (err) {
    console.error(`[GC Worker] Failed to request the GC profile for ${steamId64}:`, err.message);
  }
}

// Profiles can also arrive as events, not only through the request callback.
csgo.on("playersProfile", (profile) => {
  if (!profile?.account_id) return;
  saveProfile(accountIdToSteamId64(profile.account_id), profile);
});

client.on("friendRelationship", (steamID, relationship) => {
  const steamId64 = typeof steamID.getSteamID64 === "function" ? steamID.getSteamID64() : String(steamID);

  if (relationship === SteamUser.EFriendRelationship.RequestRecipient) {
    console.log(`[GC Worker] Incoming friend invite from ${steamId64}. Accepting...`);
    acceptInvite(steamID);
  }

  if (relationship === SteamUser.EFriendRelationship.Friend) syncFriend(steamId64);
});

// Reads a friend's CS2 profile, then unfriends them (the bot only keeps a friend long enough to sync).
function syncFriend(steamId64) {
  if (syncing.has(steamId64)) return;
  syncing.add(steamId64);
  console.log(`[GC Worker] Friendship active with ${steamId64}. Requesting CS2 profile...`);
  if (csgo.haveGCSession) requestProfile(steamId64);
  else waitingForGc.add(steamId64);

  setTimeout(() => {
    client.removeFriend(steamId64);
    waitingForGc.delete(steamId64);
    syncing.delete(steamId64);
    console.log(`[GC Worker] Unfriended ${steamId64} after the profile sync.`);
  }, UNFRIEND_AFTER_MS);
}

// Players who were already friends before the bot (re)started never trigger a friendRelationship
// event, so their data would stay stale. Sync them whenever the GC connects.
function syncExistingFriends() {
  if (!client.myFriends) return;
  for (const [steamId64, relationship] of Object.entries(client.myFriends)) {
    if (relationship === SteamUser.EFriendRelationship.Friend) syncFriend(steamId64);
  }
}

csgo.on("connectedToGC", () => {
  console.log("[GC Worker] Connected to CS2 Game Coordinator!");
  sweepPendingInvites();
  for (const steamId64 of waitingForGc) requestProfile(steamId64);
  waitingForGc.clear();
  syncExistingFriends();
  startMatchPoller();
});

// Looks for saved Valve match share codes that have no demo link yet and asks the GC about them.
function startMatchPoller() {
  if (matchPollerStarted) return;
  matchPollerStarted = true;
  setInterval(async () => {
    try {
      if (!csgo.haveGCSession) return;
      const db = await getDb();
      const match = await db.collection("valvematches").findOne({ demoUrl: { $exists: false } });
      if (!match) return;

      console.log(`[GC Worker] Inspecting share code: ${match.shareCode}`);
      const decoded = decodeMatchShareCode(match.shareCode);
      csgo.requestGame(decoded.matchId, decoded.outcomeId || decoded.reservationId, decoded.tvPort || decoded.token);
    } catch (err) {
      console.error("[GC Worker] Error in match queue polling:", err.message);
    }
  }, MATCH_POLL_INTERVAL_MS);
}

csgo.on("matchList", async (matches) => {
  if (!matches || matches.length === 0) return;
  const match = matches[0];
  console.log(`[GC Worker] Match telemetry received for Match ID: ${match.matchid}`);

  try {
    const db = await getDb();
    await db.collection("valvematches").updateOne(
      { matchId: { $regex: match.matchid.toString() } },
      { $set: { demoUrl: match.roundstats_legacy?.map || `valve_demo_${match.matchid}`, updatedAt: new Date() } }
    );
  } catch (err) {
    console.error("[GC Worker] Error saving GC match details:", err.message);
  }
});
