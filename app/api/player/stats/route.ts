// GET /api/player/stats?steamId64=<SteamID64>
// Combat stats (K/D, ADR, HS%, kills, deaths, matches) saved for a player.
// 400 for an invalid SteamID, 404 if no stats have been saved yet.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { readSteamIdParam, GENERIC_SERVER_ERROR } from "@/lib/apiInput";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams);
  if ("response" in input) return input.response;
  const steamId = input.steamId;

  try {
    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    // 1. First check player_ranks
    let doc = await db.collection("player_ranks").findOne({
      $or: [{ steamId64: steamId }, { steamId }],
    });

    // 2. If not found or stats empty, check player_stats
    if (!doc || !doc.kdRatio) {
      const statsDoc = await db.collection("player_stats").findOne({
        $or: [{ steamId64: steamId }, { steamId }],
      });
      if (statsDoc) {
        doc = { ...doc, ...statsDoc };
      }
    }

    if (!doc) {
      return errorResponse("Stats not found", 404, "NOT_FOUND");
    }

    return successResponse({
      kdRatio: doc.kdRatio ?? 0,
      adr: doc.adr ?? 0,
      headshotPct: doc.headshotPct ?? 0,
      totalKills: doc.totalKills ?? 0,
      totalDeaths: doc.totalDeaths ?? 0,
      totalMatches: doc.totalMatches ?? 0,
    });
  } catch (err: unknown) {
    console.error("[Player Stats Error]", err);
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }
}
