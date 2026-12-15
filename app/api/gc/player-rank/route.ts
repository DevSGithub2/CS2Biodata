// GET /api/gc/player-rank?steamId64=<SteamID64 | vanity name | profile URL>
// Premier rating, map ranks and Wingman rank that the GC worker saved for a player.
// Always answers 200: a player who never synced (or any failure) gets an "uncalibrated" record,
// which is what the player page shows in that case.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { resolveToSteamId64 } from "@/lib/services/steam";
import type { PlayerRankRecord, StoredDossier } from "@/types/gc";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const rawQuery = searchParams.get("steamId64")?.trim();

  if (!rawQuery || rawQuery === "undefined" || rawQuery === "null") {
    return NextResponse.json({
      steamId64: "",
      premier: { activeSeason: { rating: 0, wins: 0 }, seasons: [] },
      mapRanks: [],
      wingman: { wins: 0, rankId: 0, bestRankId: 0 },
      isCalibrated: false,
    });
  }

  try {
    // 1. Universal Resolution: Convert any input (vanity, URL, SteamID) to 17-digit numeric SteamID64
    let targetSteamId64 = rawQuery;
    if (!/^\d{17}$/.test(targetSteamId64)) {
      try {
        const resolved = await resolveToSteamId64(rawQuery);
        if (resolved) targetSteamId64 = resolved;
      } catch (resolveErr) {
        console.error("[GC Rank] SteamID resolution failed:", resolveErr);
      }
    }

    // Shared connection pool (lib/mongodb.ts) instead of a new connection per request.
    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    // 2. Strict ID search in player_ranks
    let record = (await db.collection("player_ranks").findOne({
      $or: [{ steamId64: targetSteamId64 }, { steamId: targetSteamId64 }]
    })) as PlayerRankRecord | null;

    // 3. Fallback to dossiers strictly matching targetSteamId64
    if (!record || !record.premier?.activeSeason?.rating) {
      const dossier = (await db.collection("dossiers").findOne({
        $or: [
          { steamId64: targetSteamId64 },
          { steamId: targetSteamId64 },
          { "identifiers.steamID64": targetSteamId64 },
          { "steam.identifiers.steamID64": targetSteamId64 }
        ]
      })) as StoredDossier | null;

      if (dossier) {
        // Look for rank_type_id: 6 (Premier) inside protobuf rankings array if present
        const premierRanking = Array.isArray(dossier.rankings)
          ? dossier.rankings.find((r) => r.rank_type_id === 6 || r.rank_type_id === 2)
          : null;

        const rating = Number(
          premierRanking?.rank_id ??
          dossier.premier?.activeSeason?.rating ??
          dossier.premier?.rating ??
          dossier.premierRating ??
          dossier.premier_rank ??
          0
        );

        const wins = Number(
          premierRanking?.wins ??
          dossier.premier?.activeSeason?.wins ??
          dossier.premier?.wins ??
          dossier.premierWins ??
          0
        );

        record = {
          _id: dossier._id,
          steamId64: targetSteamId64,
          premier: {
            activeSeason: { rating, wins },
            seasons: dossier.premier?.seasons || []
          },
          premierRating: rating,
          premierWins: wins,
          isCalibrated: rating > 0,
          rankings: dossier.rankings || []
        };
      }
    }

    // 4. If ID has never synced with GC bot, return clean uncalibrated state
    if (!record) {
      return NextResponse.json({
        steamId64: targetSteamId64,
        premier: { activeSeason: { rating: 0, wins: 0 }, seasons: [] },
        mapRanks: [],
        wingman: { wins: 0, rankId: 0, bestRankId: 0 },
        isCalibrated: false,
      });
    }

    return NextResponse.json(record);
  } catch (err: unknown) {
    console.error("[GC Player Rank Error]:", err);
    return NextResponse.json({
      steamId64: rawQuery,
      premier: { activeSeason: { rating: 0, wins: 0 }, seasons: [] },
      mapRanks: [],
      wingman: { wins: 0, rankId: 0, bestRankId: 0 },
      isCalibrated: false,
    });
  }
}
