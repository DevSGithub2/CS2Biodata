// GET /api/friends?steamId64=<SteamID64>
// The player's Steam friends (up to the Steam API limits) with VAC/game ban status for each,
// banned friends first: { success: true, data: { friends, isPrivate } }. 400 for an invalid SteamID.
// The Steam calls live in lib/services/friends.ts.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { successResponse, handleApiError } from "@/lib/apiResponse";
import { readSteamIdParam } from "@/lib/apiInput";
import { fetchFriendsWithBans } from "@/lib/services/friends";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId64"]);
  if ("response" in input) return input.response;

  try {
    return successResponse(await fetchFriendsWithBans(input.steamId));
  } catch (err: unknown) {
    // Includes a missing STEAM_API_KEY: logged on the server, generic 500 for the visitor.
    return handleApiError(err, "Friends Error");
  }
}
