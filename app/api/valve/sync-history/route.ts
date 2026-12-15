// POST /api/valve/sync-history  { authCode, knownCode, steamId? }
//   Crawls up to 20 matches forward from knownCode for the signed-in user and saves them.
//   401 if not signed in, 403 if steamId is someone else's, 400 for invalid codes.
// GET  /api/valve/sync-history?steamId=...  Read-only list of saved matches.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { authorizeAccountWrite } from "@/lib/apiAuth";
import { errorResponse } from "@/lib/apiResponse";
import { ValveHistorySyncSchema } from "@/lib/schemas";
import { readSteamIdParam } from "@/lib/apiInput";
import { getMongoClient } from "@/lib/mongodb";
import { decodeShareCode } from "@/lib/sharecode";
import * as Sentry from "@sentry/nextjs";
import { requireEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "write");
  if (limited) return limited;

  try {
    const body = ValveHistorySyncSchema.safeParse(await req.json().catch(() => null));
    if (!body.success) {
      return errorResponse(body.error.issues[0]?.message ?? "Invalid request body", 400, "VALIDATION_ERROR");
    }

    // The account comes from the signed session, never from the request body.
    const auth = authorizeAccountWrite(req.cookies, body.data.steamId);
    if ("response" in auth) return auth.response;
    const steamId = auth.steamId;
    const { authCode, knownCode } = body.data;

    const STEAM_API_KEY = requireEnv("STEAM_API_KEY");

    const client = await getMongoClient();
    const db = client.db("cs2biodata");
    const collection = db.collection("valve_matches");

    const matchesFound: { steamId: string; shareCode: string; decoded: ReturnType<typeof decodeShareCode>; syncedAt: Date }[] = [];
    let currentCode = knownCode.trim();

    // 1. First parse and save the known initial code
    const initialDecoded = decodeShareCode(currentCode);
    matchesFound.push({
      steamId,
      shareCode: currentCode,
      decoded: initialDecoded,
      syncedAt: new Date(),
    });

    // 2. Crawl Valve API up to 20 chronological matches forward
    let hasNext = true;
    let iterations = 0;

    while (hasNext && iterations < 20) {
      iterations++;
      const url = `https://api.steampowered.com/ICSGOPlayers_730/GetNextMatchSharingCode/v1?key=${STEAM_API_KEY}&steamid=${steamId}&steamidkey=${encodeURIComponent(
        authCode.trim()
      )}&knowncode=${encodeURIComponent(currentCode)}`;

      const res = await fetch(url);

      if (res.status === 202) {
        // HTTP 202 Accepted means no newer matches exist (end of timeline)
        hasNext = false;
        break;
      }

      if (!res.ok) {
        hasNext = false;
        break;
      }

      const data = await res.json();
      const nextCode = data.result?.nextcode;

      if (!nextCode || nextCode === "n/a" || nextCode === currentCode) {
        hasNext = false;
        break;
      }

      const decoded = decodeShareCode(nextCode);
      matchesFound.push({
        steamId,
        shareCode: nextCode,
        decoded,
        syncedAt: new Date(),
      });

      currentCode = nextCode;
    }

    // 3. Batch upsert discovered matches into Atlas
    for (const match of matchesFound) {
      await collection.updateOne(
        { steamId, shareCode: match.shareCode },
        { $set: match },
        { upsert: true }
      );
    }

    return NextResponse.json({
      success: true,
      syncedCount: matchesFound.length,
      matches: matchesFound,
    });
  } catch (error: unknown) {
    Sentry.captureException(error);
    console.error("[Sync History Error]", error);
    return errorResponse("Something went wrong. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId"]);
  if ("response" in input) return input.response;
  const steamId = input.steamId;

  try {
    const client = await getMongoClient();
    const matches = await client
      .db("cs2biodata")
      .collection("valve_matches")
      .find({ steamId })
      .sort({ syncedAt: -1 })
      .limit(30)
      .toArray();

    return NextResponse.json({ success: true, matches });
  } catch (error: unknown) {
    console.error("[Sync History GET Error]", error);
    return errorResponse("Something went wrong. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}
