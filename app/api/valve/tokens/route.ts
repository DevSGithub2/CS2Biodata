// GET /api/valve/tokens?steamId=<SteamID64>
// Tells the Valve sync banner whether the signed-in user has linked their match history code:
// { success: true, data: { connected, lastKnownMatchCode?, lastCheckedAt? } }.
// Only answers for your own account: anyone else (or a visitor who isn't signed in) always
// gets { connected: false }, so the route reveals nothing about other users. The auth code
// itself is never returned. 400 for an invalid SteamID.
import { NextRequest } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { readSteamIdParam } from "@/lib/apiInput";
import { successResponse, handleApiError } from "@/lib/apiResponse";
import { getSessionSteamId } from "@/lib/session";
import { getMongoClient } from "@/lib/mongodb";
import { HAS_AUTH_CODE_FILTER, type ValveTokenDoc } from "@/lib/services/valveTokens";

export const dynamic = "force-dynamic";

// Per-user data: never let a browser or CDN cache it.
const NO_CACHE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId", "steamId64"]);
  if ("response" in input) return input.response;

  if (getSessionSteamId(req.cookies) !== input.steamId) {
    return successResponse({ connected: false }, 200, NO_CACHE_HEADERS);
  }

  try {
    const client = await getMongoClient();
    const token = await client
      .db("cs2biodata")
      .collection<ValveTokenDoc>("valvetokens")
      .findOne(
        { steamId: input.steamId, ...HAS_AUTH_CODE_FILTER },
        // Only the fields we return: the (encrypted) auth code never leaves the database.
        { projection: { _id: 0, lastKnownMatchCode: 1, lastCrawledAt: 1, updatedAt: 1 } }
      );

    if (!token) return successResponse({ connected: false }, 200, NO_CACHE_HEADERS);

    return successResponse(
      {
        connected: true,
        lastKnownMatchCode: token.lastKnownMatchCode ?? null,
        lastCheckedAt: token.lastCrawledAt ?? token.updatedAt ?? null,
      },
      200,
      NO_CACHE_HEADERS
    );
  } catch (err) {
    return handleApiError(err, "Valve Tokens Error");
  }
}
