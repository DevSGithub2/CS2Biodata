// GET /api/player/audit?query=<SteamID64 | vanity name | profile URL>
// Builds the full player profile (Steam, bans, FACEIT, friends, inventory, matches).
// Returns 400 for an empty or over-long query, 404 if Steam has no such player, 502 if Steam is down.
// The data collection and MongoDB cache live in lib/services/playerAudit.ts.
import { rateLimit } from "@/lib/rateLimit";
import { SteamApiError } from "@/lib/services/steam";
import { getPlayerAudit } from "@/lib/services/playerAudit";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { PlayerLookupQuerySchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limited = await rateLimit(request, "lookup");
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const parsedQuery = PlayerLookupQuerySchema.safeParse(searchParams.get("query") ?? "");
  if (!parsedQuery.success) {
    return errorResponse(parsedQuery.error.issues[0].message, 400, "INVALID_QUERY");
  }

  try {
    const audit = await getPlayerAudit(parsedQuery.data);
    if (!audit) {
      return errorResponse("No Steam account matches this SteamID, vanity name or profile URL.", 404, "PLAYER_NOT_FOUND");
    }
    return successResponse(audit);
  } catch (err: unknown) {
    console.error("[Player Audit Error]", err);
    // Keep internal details (env var names, stack traces) out of the response.
    if (err instanceof SteamApiError) {
      return errorResponse("Steam is not responding right now. Please try again in a minute.", 502, "STEAM_UNAVAILABLE");
    }
    return errorResponse("Something went wrong while loading this player. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}
