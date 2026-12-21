// GET /api/player/stats?steamId64=<SteamID64>
// FACEIT stats for the Overview tab: level, Elo, lifetime stats, ADR and recent form
// (see lib/services/combatStats.ts). Returns { faceit: {...} | null }; null = no FACEIT profile.
import { NextRequest } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { successResponse, handleApiError } from "@/lib/apiResponse";
import { readSteamIdParam } from "@/lib/apiInput";
import { getCombatStats } from "@/lib/services/combatStats";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams);
  if ("response" in input) return input.response;

  try {
    return successResponse(await getCombatStats(input.steamId));
  } catch (err: unknown) {
    return handleApiError(err, "Player Stats Error");
  }
}
