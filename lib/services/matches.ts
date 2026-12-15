import { getMongoClient } from "@/lib/mongodb";

export async function storeMatchRecord(matchData: {
  matchId: string;
  shareCode?: string;
  map: string;
  score: string;
  durationSeconds?: number;
  players: Array<{
    steamId64: string;
    kills: number;
    deaths: number;
    assists: number;
    adr: number;
    headshotPercent: number;
    mvps: number;
  }>;
}) {
  try {
    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    await db.collection("matches").updateOne(
      { matchId: matchData.matchId },
      {
        $set: {
          ...matchData,
          createdAt: new Date()
        }
      },
      { upsert: true }
    );
    return { success: true };
  } catch (error: unknown) {
    console.error("[Match Ingestion Error]", error);
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function getPlayerMatchHistory(steamId64: string, limit = 10) {
  try {
    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    return await db
      .collection("matches")
      .find({ "players.steamId64": steamId64 })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  } catch {
    // History is optional on the player page; an empty list is a safe fallback.
    return [];
  }
}
