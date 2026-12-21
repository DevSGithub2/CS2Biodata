// Turns a CS2 Game Coordinator player profile into the record the website reads (player_ranks).
// Pure functions (no network or database), so tests/gcProfile.test.ts can check them with the
// exact data shape the GC sends.

// Valve's rank_type_id values, confirmed against a real GC answer (Premier rating 21,069, 56 wins):
//   11 = CS2 Premier (rank_id is the CS Rating), 7 = Wingman (rank_id is the rank, 0 = unranked).
const RANK_TYPE_PREMIER = 11;
const RANK_TYPE_WINGMAN = 7;

const STEAM_ID64_BASE = 76561197960265728n;

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** SteamID64 (string) from the GC's 32-bit account id. */
function accountIdToSteamId64(accountId) {
  return (BigInt(accountId) + STEAM_ID64_BASE).toString();
}

function findRanking(rankings, rankTypeId) {
  return (rankings || []).find((entry) => entry.rank_type_id === rankTypeId) || null;
}

/**
 * The player's Premier rating and wins. A rating of 0 with a few wins means the player has not
 * finished the 10 placement matches yet, so they are "not rated" on the site.
 */
function readPremier(profile) {
  const entry = findRanking(profile.rankings, RANK_TYPE_PREMIER);
  return { rating: toNumber(entry?.rank_id), wins: toNumber(entry?.wins) };
}

function readWingman(profile) {
  const entry = findRanking(profile.rankings, RANK_TYPE_WINGMAN);
  return { rankId: toNumber(entry?.rank_id), wins: toNumber(entry?.wins) };
}

/** Commendations in the names the website uses; null when the GC sent none. */
function readCommendations(profile) {
  const raw = profile.commendation;
  if (!raw) return null;
  return {
    friendly: toNumber(raw.cmd_friendly),
    teacher: toNumber(raw.cmd_teaching),
    leader: toNumber(raw.cmd_leader),
  };
}

/**
 * Everything the website needs about one player, ready to save with updateOne({ steamId64 }, { $set }).
 * `now` is passed in so tests don't depend on the clock.
 */
function buildRankRecord(steamId64, profile, now = new Date()) {
  const premier = readPremier(profile);
  const wingman = readWingman(profile);
  const commendations = readCommendations(profile);
  const playerLevel = toNumber(profile.player_level);

  const record = {
    steamId: steamId64,
    steamId64,
    premierRating: premier.rating,
    premierWins: premier.wins,
    premier: { activeSeason: { rating: premier.rating, wins: premier.wins }, seasons: [] },
    wingman: { rankId: wingman.rankId, bestRankId: wingman.rankId, wins: wingman.wins },
    rankings: profile.rankings || [],
    isCalibrated: premier.rating > 0,
    updatedAt: now,
  };
  if (commendations) record.commendations = commendations;
  if (playerLevel > 0) record.playerLevel = playerLevel;
  return record;
}

module.exports = {
  RANK_TYPE_PREMIER,
  RANK_TYPE_WINGMAN,
  accountIdToSteamId64,
  buildRankRecord,
  readCommendations,
  readPremier,
  readWingman,
};
