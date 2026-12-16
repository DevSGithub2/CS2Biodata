// GET /api/player/audit?query=<SteamID64 | vanity name | profile URL>
// Builds the full player profile (Steam, bans, FACEIT, friends, inventory, matches).
// Returns 400 for an empty or over-long query, 404 if Steam has no such player, 502 if Steam is down.
import { rateLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";
import {
  resolveToSteamId64,
  fetchSteamProfileAndBans,
  fetchFriendNetworkAudit,
  getPlayerExtraSteamTelemetry,
  SteamApiError,
} from "@/lib/services/steam";
import { errorResponse } from "@/lib/apiResponse";
import { PlayerLookupQuerySchema, SteamIdSchema } from "@/lib/schemas";
import { fetchFaceitStats } from "@/lib/services/faceit";
import { fetchCS2Inventory } from "@/lib/services/inventory";
import { enrichInventoryWithPrices } from "@/lib/services/pricing";
import { getPlayerMatchHistory } from "@/lib/services/matches";
import { getMongoClient } from "@/lib/mongodb";
import { optionalEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = await rateLimit(request, "lookup");
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const parsedQuery = PlayerLookupQuerySchema.safeParse(searchParams.get("query") ?? "");
  if (!parsedQuery.success) {
    return errorResponse(parsedQuery.error.issues[0].message, 400, "INVALID_QUERY");
  }
  const query = parsedQuery.data;

  const playerNotFound = () =>
    errorResponse("No Steam account matches this SteamID, vanity name or profile URL.", 404, "PLAYER_NOT_FOUND");

  try {
    const steamId64 = await resolveToSteamId64(query);
    // resolveToSteamId64 returns the input unchanged when Steam can't resolve a vanity name.
    if (!SteamIdSchema.safeParse(steamId64).success) {
      return playerNotFound();
    }
    const STEAM_API_KEY = optionalEnv("STEAM_API_KEY");

    // 1. Check MongoDB Atlas Cached Player Record (5-minute TTL)
    let client;
    let db;
    try {
      client = await getMongoClient();
      db = client.db("cs2biodata");
      const cached = await db.collection("players").findOne({
          steamId64,
          updatedAt: { $gt: new Date(Date.now() - 5 * 60 * 1000) }
      });
      if (cached && Number(cached.steamLevel) > 0) {
        return NextResponse.json({
          ...cached,
          source: "mongodb_cache",
          cacheAgeSeconds: Math.round((Date.now() - new Date(cached.updatedAt).getTime()) / 1000)
        });
      }
    } catch (dbErr) {
      console.warn("[MongoDB Read Miss]", dbErr);
    }

    // 2. Parallel Live Ingestion including Live Steam Level
    const fetchLiveLevel = async (): Promise<number> => {
      try {
        if (!STEAM_API_KEY) return 0;
        const res = await fetch(
          `https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?key=${STEAM_API_KEY}&steamid=${steamId64}`,
          { next: { revalidate: 300 } }
        );
        if (res.ok) {
          const json = await res.json();
          return typeof json.response?.player_level === "number" ? json.response.player_level : 0;
        }
      } catch {}
      return 0;
    };

    const [steamProfileRaw, liveLevel, faceitData, friendAudit, rawInventory, matchHistory] = await Promise.all([
      fetchSteamProfileAndBans(steamId64),
      fetchLiveLevel(),
      fetchFaceitStats(steamId64),
      fetchFriendNetworkAudit(steamId64),
      fetchCS2Inventory(steamId64),
      getPlayerMatchHistory(steamId64, 5)
    ]);

    if (!steamProfileRaw) {
      return playerNotFound();
    }

    // 3. Calculate dynamic tenure
    const rawTime = steamProfileRaw.timeCreated;
    const timeCreated = rawTime ? Number(rawTime) : null;
    const yearsOld = timeCreated
      ? Math.max(0, Math.floor((Date.now() - timeCreated * 1000) / (365.25 * 24 * 3600 * 1000)))
      : null;

    // Enriched Steam Profile object without mutating strictly typed interfaces
    const steamProfile = {
      ...steamProfileRaw,
      steamLevel: liveLevel,
      level: liveLevel,
      yearsOld,
      timeCreated
    };

    // 4. Price inventory items
    const pricedInventory = await enrichInventoryWithPrices(steamId64, rawInventory.items);

    
    const steamApiKey = optionalEnv("STEAM_API_KEY");
    let extraTelemetry = { playtimeHours: null, friendsCount: null };
    try {
      if (steamId64 && steamApiKey) {
        extraTelemetry = await getPlayerExtraSteamTelemetry(steamId64, steamApiKey);
      }
    } catch (e) {
      console.error("[Audit Telemetry Fetch Error]:", e);
    }

    

    const auditPayload = {
      steamId64,
      friendsCount: extraTelemetry?.friendsCount ?? (friendAudit?.totalFriends || null),
      playtimeTotalHours: extraTelemetry?.playtimeHours ?? null,
      steamLevel: liveLevel,
      level: liveLevel,
      yearsOld,
      steam: {
        ...steamProfile,
        friendsCount: extraTelemetry?.friendsCount ?? (friendAudit?.totalFriends || null),
        playtimeTotalHours: extraTelemetry?.playtimeHours ?? null
      },
      faceit: faceitData,
      network: friendAudit,
      inventory: {
        totalItems: pricedInventory.items.length,
        totalValuationUSD: pricedInventory.totalValuationUSD,
        items: pricedInventory.items
      },
      matches: matchHistory,
      updatedAt: new Date()
    };

    // 5. Save to MongoDB Atlas
    if (db) {
      await db.collection("players").updateOne(
        { steamId64 },
        { $set: auditPayload },
        { upsert: true }
      ).catch(() => {});
    }

    return NextResponse.json({
      ...auditPayload,
      source: "live_aggregated"
    });
  } catch (err: unknown) {
    console.error("[Player Audit Error]", err);
    // Keep internal details (env var names, stack traces) out of the response.
    if (err instanceof SteamApiError) {
      return errorResponse("Steam is not responding right now. Please try again in a minute.", 502, "STEAM_UNAVAILABLE");
    }
    return errorResponse("Something went wrong while loading this player. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}
