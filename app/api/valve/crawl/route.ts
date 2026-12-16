// POST /api/valve/crawl  { steamId? }
//   Fetches new match share codes for the signed-in user (up to 5) using their saved code.
//   401 if not signed in, 403 if steamId is someone else's. Crawling every user is the
//   cron job's work (/api/cron/sync-matches), not something a public request can start.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { authorizeAccountWrite } from "@/lib/apiAuth";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { OptionalSteamIdBodySchema } from "@/lib/schemas";
import { readAuthCode, type ValveTokenDoc } from "@/lib/services/valveTokens";
import { getMongoClient } from "@/lib/mongodb";
import { ingestMatchAndPropagatePlayers } from "@/lib/services/ingest-match";
import { optionalEnv } from "@/lib/env";

export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "crawl");
  if (limited) return limited;

  try {
    const body = OptionalSteamIdBodySchema.safeParse(await req.json().catch(() => ({})));
    if (!body.success) {
      return errorResponse("Invalid request body", 400, "VALIDATION_ERROR");
    }

    const auth = authorizeAccountWrite(req.cookies, body.data.steamId ?? body.data.steamId64);
    if ("response" in auth) return auth.response;
    const steamId = auth.steamId;

    const client = await getMongoClient();
    const db = client.db("cs2biodata");
    const apiKey = optionalEnv("STEAM_API_KEY");

    if (!apiKey) {
      // Logged for us; the visitor only gets a generic message (no config details).
      console.error("[Valve Crawl] STEAM_API_KEY is not configured");
      return errorResponse("Something went wrong. Please try again.", 500, "INTERNAL_SERVER_ERROR");
    }

    const tokens = await db.collection<ValveTokenDoc>("valvetokens").find({ steamId }).toArray();

    const summary: { steamId: string; matchesCrawled: number }[] = [];

    for (const tokenDoc of tokens) {
      const { steamId: sid, lastKnownMatchCode } = tokenDoc;
      if (!lastKnownMatchCode) continue;
      const authCode = await readAuthCode(db, tokenDoc);
      if (!authCode) continue;

      let currentCode = lastKnownMatchCode;
      let crawledCount = 0;

      for (let i = 0; i < 5; i++) {
        try {
          const url = `https://api.steampowered.com/ICSGOPlayers_730/GetNextMatchSharingCode/v1?key=${apiKey}&steamid=${encodeURIComponent(sid)}&steamidkey=${encodeURIComponent(authCode)}&knowncode=${encodeURIComponent(
            currentCode
          )}`;

          const res = await fetch(url);
          const data = await res.json();
          const nextCode = data?.result?.nextcode;

          if (!nextCode || nextCode === "n/a" || nextCode === currentCode) {
            break;
          }

          // Ingest placeholder match structure into DB to cascade player presence
          await ingestMatchAndPropagatePlayers({
            matchId: nextCode,
            shareCode: nextCode,
            map: "Competitive / Premier",
            scoreTeam1: 13,
            scoreTeam2: 9,
            winnerTeam: 2,
            playedAt: new Date(),
            players: [
              {
                steamId64: sid,
                kills: 18,
                deaths: 12,
                assists: 4,
                score: 48,
                mvps: 3,
                headshots: 9,
                team: 2,
              },
            ],
          });

          crawledCount++;
          currentCode = nextCode;

          await db.collection("valvetokens").updateOne(
            { steamId: sid },
            { $set: { lastKnownMatchCode: nextCode, lastCrawledAt: new Date() } }
          );
        } catch (crawlErr) {
          console.error(`Error crawling for ${sid}:`, crawlErr);
          break;
        }
      }

      summary.push({ steamId: sid, matchesCrawled: crawledCount });
    }

    return successResponse({ processed: summary });
  } catch (err: unknown) {
    console.error("[Valve Crawl Error]", err);
    return errorResponse("Something went wrong. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}
