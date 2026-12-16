// GET /api/matches?steamId=<SteamID64>
// Matches queued through /api/matches/sync that include this player: { success: true, data: { matches } }.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { getMongoClient } from "@/lib/mongodb";
import { readSteamIdParam, GENERIC_SERVER_ERROR } from "@/lib/apiInput";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId", "steamId64", "q"]);
  if ("response" in input) return input.response;
  const steamId = input.steamId;

  try {
    const client = await getMongoClient();
    const db = client.db();

    const matches = await db
      .collection("matches")
      .find({
        $or: [{ steamId64: steamId }, { "scoreboard.steamId64": steamId }],
      })
      .sort({ updatedAt: -1, _id: -1 })
      .toArray();

    return successResponse({ matches });
  } catch (err: unknown) {
    console.error("[Matches GET Error]", err);
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }
}
