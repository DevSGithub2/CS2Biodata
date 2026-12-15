// POST /api/gc-sync  { steamId64 }
// Read-only: returns the Premier/Wingman ranks the GC bot saved for a player.
// Public data, so no sign-in needed; the SteamID is validated before it reaches MongoDB.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { errorResponse } from "@/lib/apiResponse";
import { SteamIdSchema } from "@/lib/schemas";

export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  try {
    const body = await req.json().catch(() => ({}));
    // Accept a string only: an object like { "$ne": null } would otherwise match any record.
    const steamId64 = SteamIdSchema.safeParse(body?.steamId64 ?? body?.steamId);
    if (!steamId64.success) {
      return errorResponse("A valid 17-digit SteamID64 is required.", 400, "VALIDATION_ERROR");
    }

    const client = await getMongoClient();
    const db = client.db("cs2biodata");
    const cached = await db.collection("player_ranks").findOne({ steamId64: steamId64.data });

    if (!cached) {
      return NextResponse.json({
        success: false,
        error: "No GC session recorded yet. Ensure GC bot is active and befriend the bot on Steam.",
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        premier: cached.premier,
        wingman: cached.wingman,
        mapRanks: cached.mapRanks || [],
        commendations: cached.commendations,
        medals: cached.medals,
        updatedAt: cached.updatedAt,
      },
    });
  } catch (error: unknown) {
    console.error("[GC Sync Error]", error);
    return errorResponse("Failed to load GC sync data.", 500, "INTERNAL_SERVER_ERROR");
  }
}
