// GET /api/faceit?steamId=<SteamID64>
// FACEIT level, Elo, stats and recent matches for a Steam account (lib/services/faceit.ts).
// 400 for an invalid SteamID, 404 if the player has no FACEIT CS2 profile.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { fetchFaceitStats } from "@/lib/services/faceit";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { readSteamIdParam } from "@/lib/apiInput";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId", "steamId64"]);
  if ("response" in input) return input.response;

  const data = await fetchFaceitStats(input.steamId);
  if (!data) {
    return errorResponse("No FACEIT profile found", 404, "NOT_FOUND");
  }

  return successResponse(data);
}
