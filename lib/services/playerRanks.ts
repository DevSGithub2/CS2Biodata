import { getMongoClient } from "@/lib/mongodb";
import type { PlayerRankRecord, StoredDossier } from "@/types/gc";

// Premier rating, map ranks and Wingman rank the GC worker saved for a SteamID64, or null if
// the bot never synced this player. Used by /api/gc/player-rank and the compare feature.
export async function findStoredPlayerRank(steamId64: string): Promise<PlayerRankRecord | null> {
  const client = await getMongoClient();
  const db = client.db("cs2biodata");

  // 1. Ranks saved by the GC worker.
  let record = (await db.collection("player_ranks").findOne({
    $or: [{ steamId64 }, { steamId: steamId64 }]
  })) as PlayerRankRecord | null;

  // 2. Older records: build the same shape from a saved dossier.
  if (!record || !record.premier?.activeSeason?.rating) {
    const dossier = (await db.collection("dossiers").findOne({
      $or: [
        { steamId64 },
        { steamId: steamId64 },
        { "identifiers.steamID64": steamId64 },
        { "steam.identifiers.steamID64": steamId64 }
      ]
    })) as StoredDossier | null;

    if (dossier) {
      // Premier is rank_type_id 11 in the GC's rankings array (6 and 2 are what older code looked for).
      const premierRanking = Array.isArray(dossier.rankings)
        ? dossier.rankings.find((r) => r.rank_type_id === 11 || r.rank_type_id === 6 || r.rank_type_id === 2)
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
        steamId64: steamId64,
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

  return record;
}
