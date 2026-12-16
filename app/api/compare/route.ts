// GET /api/compare?a=<player>&b=<player>   (each a SteamID64, vanity name or Steam profile URL)
// Side-by-side stats for two players with the better side marked per stat:
// { success: true, data: { a, b, rows: [{ key, label, a, b, winner }] } }.
// 400 for missing/too-long input, 404 if a player doesn't exist (error.details.notFound
// says which: ["a"], ["b"] or both), 502 if Steam is down, 429 when rate limited.
import { NextRequest } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { CompareQuerySchema } from "@/lib/schemas";
import { successResponse, errorResponse, handleApiError } from "@/lib/apiResponse";
import { comparePlayers } from "@/lib/services/compare";
import { SteamApiError } from "@/lib/services/steam";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "compare");
  if (limited) return limited;

  const params = req.nextUrl.searchParams;
  const input = CompareQuerySchema.safeParse({ a: params.get("a") ?? "", b: params.get("b") ?? "" });
  if (!input.success) {
    return errorResponse(input.error.issues[0].message, 400, "VALIDATION_ERROR");
  }

  try {
    const outcome = await comparePlayers(input.data.a, input.data.b);
    if ("notFound" in outcome) {
      const which = outcome.notFound.map((side) => `player ${side.toUpperCase()}`).join(" and ");
      return errorResponse(`No Steam account matches ${which}.`, 404, "PLAYER_NOT_FOUND", {
        notFound: outcome.notFound,
      });
    }
    return successResponse(outcome.result);
  } catch (err) {
    if (err instanceof SteamApiError) {
      console.error("[Compare] Steam unavailable:", err);
      return errorResponse("Steam is not responding right now. Please try again in a minute.", 502, "STEAM_UNAVAILABLE");
    }
    return handleApiError(err, "Compare Error");
  }
}
