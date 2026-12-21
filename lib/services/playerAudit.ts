import type { Db } from "mongodb";
import { optionalEnv } from "@/lib/env";
import { getMongoClient } from "@/lib/mongodb";
import { SteamIdSchema } from "@/lib/schemas";
import {
  fetchFriendNetworkAudit,
  fetchSteamLevel,
  fetchSteamProfileAndBans,
  getPlayerExtraSteamTelemetry,
  resolveToSteamId64,
} from "@/lib/services/steam";
import { fetchFaceitStats } from "@/lib/services/faceit";
import { fetchCS2Inventory } from "@/lib/services/inventory";
import { enrichInventoryWithPrices } from "@/lib/services/pricing";
import { getPlayerMatchHistory } from "@/lib/services/matches";

// The full player profile behind the player page (/api/player/audit): Steam profile and bans,
// level, FACEIT, friends, priced inventory and recent matches, cached in MongoDB for 5 minutes.

const CACHE_TTL_MS = 5 * 60 * 1000;
const RECENT_MATCHES = 5;
const MS_PER_YEAR = 365.25 * 24 * 3600 * 1000;

/** Whole years since the Steam account was created (Unix seconds), or null when unknown. */
export function accountAgeYears(timeCreatedSeconds: number | null, now = Date.now()): number | null {
  if (!timeCreatedSeconds) return null;
  return Math.max(0, Math.floor((now - timeCreatedSeconds * 1000) / MS_PER_YEAR));
}

// MongoDB is only a cache here: when it is down, the profile is built live and not saved.
async function getPlayersDb(): Promise<Db | null> {
  try {
    return (await getMongoClient()).db("cs2biodata");
  } catch (dbErr) {
    console.warn("[MongoDB Read Miss]", dbErr);
    return null;
  }
}

async function readCachedAudit(db: Db, steamId64: string) {
  try {
    const cached = await db.collection("players").findOne({
      steamId64,
      updatedAt: { $gt: new Date(Date.now() - CACHE_TTL_MS) },
    });
    // A level of 0 means the cached copy was built while Steam was failing: rebuild it.
    if (!cached || !(Number(cached.steamLevel) > 0)) return null;
    return {
      ...cached,
      source: "mongodb_cache",
      cacheAgeSeconds: Math.round((Date.now() - new Date(cached.updatedAt).getTime()) / 1000),
    };
  } catch (dbErr) {
    console.warn("[MongoDB Read Miss]", dbErr);
    return null;
  }
}

async function buildLiveAudit(steamId64: string) {
  const steamApiKey = optionalEnv("STEAM_API_KEY");

  const [steamProfileRaw, steamLevel, faceitData, friendAudit, rawInventory, matchHistory] = await Promise.all([
    fetchSteamProfileAndBans(steamId64),
    fetchSteamLevel(steamId64, steamApiKey),
    fetchFaceitStats(steamId64),
    fetchFriendNetworkAudit(steamId64),
    fetchCS2Inventory(steamId64),
    getPlayerMatchHistory(steamId64, RECENT_MATCHES),
  ]);
  if (!steamProfileRaw) return null;

  const timeCreated = steamProfileRaw.timeCreated ? Number(steamProfileRaw.timeCreated) : null;
  const yearsOld = accountAgeYears(timeCreated);
  const pricedInventory = await enrichInventoryWithPrices(steamId64, rawInventory.items);

  let extraTelemetry: { playtimeHours: number | null; friendsCount: number | null } = {
    playtimeHours: null,
    friendsCount: null,
  };
  try {
    if (steamApiKey) extraTelemetry = await getPlayerExtraSteamTelemetry(steamId64, steamApiKey);
  } catch (e) {
    console.error("[Audit Telemetry Fetch Error]:", e);
  }

  // The full friend list count wins; the network audit's count is the fallback.
  const friendsCount = extraTelemetry.friendsCount ?? (friendAudit?.totalFriends || null);
  const playtimeTotalHours = extraTelemetry.playtimeHours ?? null;

  return {
    steamId64,
    friendsCount,
    playtimeTotalHours,
    steamLevel,
    level: steamLevel,
    yearsOld,
    steam: {
      ...steamProfileRaw,
      steamLevel,
      level: steamLevel,
      yearsOld,
      timeCreated,
      friendsCount,
      playtimeTotalHours,
    },
    faceit: faceitData,
    network: friendAudit,
    inventory: {
      totalItems: pricedInventory.items.length,
      totalValuationUSD: pricedInventory.totalValuationUSD,
      items: pricedInventory.items,
    },
    matches: matchHistory,
    updatedAt: new Date(),
  };
}

/**
 * The player page data for a SteamID64, vanity name or profile URL, or null when Steam has no
 * such player. Throws SteamApiError when Steam itself is unavailable.
 */
export async function getPlayerAudit(query: string) {
  const steamId64 = await resolveToSteamId64(query);
  // resolveToSteamId64 returns the input unchanged when Steam can't resolve a vanity name.
  if (!SteamIdSchema.safeParse(steamId64).success) return null;

  const db = await getPlayersDb();
  if (db) {
    const cached = await readCachedAudit(db, steamId64);
    if (cached) return cached;
  }

  const audit = await buildLiveAudit(steamId64);
  if (!audit) return null;

  if (db) {
    // Saving the cache is best effort: a failed write must not fail the page.
    await db
      .collection("players")
      .updateOne({ steamId64 }, { $set: audit }, { upsert: true })
      .catch(() => {});
  }
  return { ...audit, source: "live_aggregated" };
}
