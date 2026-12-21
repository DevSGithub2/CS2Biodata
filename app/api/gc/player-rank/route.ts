// GET /api/gc/player-rank?steamId64=<SteamID64 | vanity name | profile URL>
// Premier rating, map ranks and Wingman rank that the GC worker saved for a player.
// Always answers 200 { success: true, data }: a player who never synced (or any failure) gets an "uncalibrated" record,
// which is what the player page shows in that case.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { successResponse } from "@/lib/apiResponse";
import { resolveToSteamId64 } from "@/lib/services/steam";
import { findStoredPlayerRank } from "@/lib/services/playerRanks";
import { PlayerLookupQuerySchema, SteamIdSchema } from "@/lib/schemas";

// The "no data" answer the player page expects for a player the GC bot never saw.
function uncalibratedRank(steamId64: string) {
  return successResponse({
    steamId64,
    premier: { activeSeason: { rating: 0, wins: 0 }, seasons: [] },
    mapRanks: [],
    wingman: { wins: 0, rankId: 0, bestRankId: 0 },
    isCalibrated: false,
  });
}

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const rawQuery = req.nextUrl.searchParams.get("steamId64") ?? "";
  const parsedQuery = PlayerLookupQuerySchema.safeParse(rawQuery);
  // Empty, "undefined"/"null" (sent by the page before data loads) or over-long input: nothing to look up.
  if (!parsedQuery.success || parsedQuery.data === "undefined" || parsedQuery.data === "null") {
    return uncalibratedRank("");
  }
  const query = parsedQuery.data;

  try {
    // Convert any input (vanity, URL, SteamID) to a 17-digit SteamID64.
    let targetSteamId64 = query;
    if (!SteamIdSchema.safeParse(targetSteamId64).success) {
      try {
        const resolved = await resolveToSteamId64(query);
        if (resolved) targetSteamId64 = resolved;
      } catch (resolveErr) {
        console.error("[GC Rank] SteamID resolution failed:", resolveErr);
      }
    }
    // Ranks are stored by SteamID64 only, so an unresolved name can't match anything.
    if (!SteamIdSchema.safeParse(targetSteamId64).success) {
      return uncalibratedRank(targetSteamId64);
    }

    const record = await findStoredPlayerRank(targetSteamId64);
    // Never synced with the GC bot: clean uncalibrated state.
    if (!record) return uncalibratedRank(targetSteamId64);

    return successResponse(record);
  } catch (err: unknown) {
    console.error("[GC Player Rank Error]:", err);
    return uncalibratedRank(query);
  }
}
