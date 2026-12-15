// GET /api/faceit-history?playerId=<FACEIT player UUID>
// Returns the player's last 20 CS2 matches from the FACEIT Data API (FACEIT's JSON as-is).
// 400 if playerId isn't a UUID, FACEIT's status code if FACEIT fails, 500 otherwise.
import { rateLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { optionalEnv } from "@/lib/env";
import { errorResponse } from "@/lib/apiResponse";
import { GENERIC_SERVER_ERROR } from "@/lib/apiInput";

// FACEIT player IDs are UUIDs; checking the format keeps anything else out of the API URL.
const FaceitPlayerIdSchema = z.string().uuid();

export async function GET(request: Request): Promise<Response> {
  const limited = await rateLimit(request, "data");
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const playerId = FaceitPlayerIdSchema.safeParse(searchParams.get("playerId"));
  if (!playerId.success) {
    return errorResponse("A valid FACEIT playerId is required.", 400, "VALIDATION_ERROR");
  }

  const apiKey = optionalEnv("FACEIT_API_KEY");
  if (!apiKey) {
    console.error("[FACEIT History] FACEIT_API_KEY is not configured");
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }

  try {
    const res = await fetch(
      `https://open.faceit.com/data/v4/players/${playerId.data}/history?game=cs2&offset=0&limit=20`,
      {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return errorResponse(`FACEIT API responded with status ${res.status}`, res.status, "FACEIT_ERROR");
    }

    return NextResponse.json(await res.json());
  } catch (err: unknown) {
    console.error("[FACEIT History Error]", err);
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }
}
