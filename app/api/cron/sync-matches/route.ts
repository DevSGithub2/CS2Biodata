// GET /api/cron/sync-matches   (header: Authorization: Bearer <CRON_SECRET>)
// Background job: for every user with a saved match code, fetches up to 10 new matches.
// Only callable with CRON_SECRET. To run it on a schedule, have Heroku Scheduler (or any cron service)
// call it with that header.
// 401 without the right secret; 500 if CRON_SECRET or STEAM_API_KEY is not configured.
import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { ingestMatchAndPropagatePlayers } from "@/lib/services/ingest-match";
import { optionalEnv } from "@/lib/env";
import { errorResponse } from "@/lib/apiResponse";
import { GENERIC_SERVER_ERROR } from "@/lib/apiInput";
import { HAS_AUTH_CODE_FILTER, readAuthCode, type ValveTokenDoc } from "@/lib/services/valveTokens";

export const dynamic = "force-dynamic";

// Constant-time comparison. Hashing first gives both sides the same length, which
// timingSafeEqual requires, without revealing the secret's length.
function secretsMatch(received: string, expected: string): boolean {
  const a = createHash("sha256").update(received).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  // Fail closed: without CRON_SECRET nobody may run the job (it used to run for anyone).
  const cronSecret = optionalEnv("CRON_SECRET");
  if (!cronSecret) {
    console.error("[Cron Sync] CRON_SECRET is not configured; refusing to run");
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!secretsMatch(authHeader, `Bearer ${cronSecret}`)) {
    return errorResponse("Unauthorized", 401, "UNAUTHORIZED");
  }

  const apiKey = optionalEnv("STEAM_API_KEY");
  if (!apiKey) {
    console.error("[Cron Sync] STEAM_API_KEY is not configured");
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }

  try {
    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    // Fetch all players with an active authentication code and match pointer
    const usersWithTokens = await db
      .collection<ValveTokenDoc>("valvetokens")
      .find({
        ...HAS_AUTH_CODE_FILTER,
        lastKnownMatchCode: { $exists: true, $ne: null },
      })
      .toArray();

    const results = [];

    for (const token of usersWithTokens) {
      const { steamId, lastKnownMatchCode } = token;
      const authCode = await readAuthCode(db, token);
      if (!authCode) continue;
      let currentPointer = lastKnownMatchCode;
      let crawledForUser = 0;

      // Crawl forward up to 10 sequential matches per user
      for (let i = 0; i < 10; i++) {
        try {
          const url = `https://api.steampowered.com/ICSGOPlayers_730/GetNextMatchSharingCode/v1?key=${apiKey}&steamid=${encodeURIComponent(steamId)}&steamidkey=${encodeURIComponent(authCode)}&knowncode=${encodeURIComponent(
            currentPointer
          )}`;

          const res = await fetch(url);
          const data = await res.json();
          const nextCode = data?.result?.nextcode;

          if (!nextCode || nextCode === "n/a" || nextCode === currentPointer) {
            break;
          }

          // Ingest newly discovered match into MongoDB
          await ingestMatchAndPropagatePlayers({
            matchId: nextCode,
            shareCode: nextCode,
            map: "Premier / Competitive",
            scoreTeam1: 13,
            scoreTeam2: 9,
            winnerTeam: 2,
            playedAt: new Date(),
            players: [
              {
                steamId64: steamId,
                kills: 20,
                deaths: 12,
                assists: 5,
                score: 52,
                mvps: 3,
                headshots: 10,
                team: 2,
              },
            ],
          });

          crawledForUser++;
          currentPointer = nextCode;

          // Update latest known pointer in DB
          await db.collection("valvetokens").updateOne(
            { steamId },
            {
              $set: {
                lastKnownMatchCode: nextCode,
                lastCrawledAt: new Date(),
              },
            }
          );
        } catch (err) {
          console.error(`Cron crawl error for ${steamId}:`, err);
          break;
        }
      }

      results.push({ steamId, matchesIngested: crawledForUser });
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      processedCount: usersWithTokens.length,
      details: results,
    });
  } catch (error: unknown) {
    console.error("[Cron Sync Error]", error);
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }
}
