// POST /api/matches/sync  { shareCode, steamId64? }
//   Queues a CS2 match (by share code) for processing, recorded as submitted by the
//   signed-in user. 401 if not signed in, 403 if steamId64 is someone else's, 400 if invalid.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { decodeMatchShareCode } from "@/lib/services/matchCodeDecoder";
import { getMongoClient } from "@/lib/mongodb";
import { authorizeAccountWrite } from "@/lib/apiAuth";
import { errorResponse } from "@/lib/apiResponse";
import { ShareCodeBodySchema } from "@/lib/schemas";

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request, "write");
  if (limited) return limited;

  try {
    const body = ShareCodeBodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
      return errorResponse(body.error.issues[0]?.message ?? "Invalid request body", 400, "VALIDATION_ERROR");
    }

    const auth = authorizeAccountWrite(request.cookies, body.data.steamId64 ?? body.data.steamId);
    if ("response" in auth) return auth.response;
    const { shareCode } = body.data;

    const decoded = decodeMatchShareCode(shareCode);
    if (!decoded) {
      return NextResponse.json({ error: "Invalid CS2 share code format" }, { status: 400 });
    }

    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    // Upsert into matches collection
    await db.collection("matches").updateOne(
      { matchId: decoded.matchId },
      {
        $set: {
          matchId: decoded.matchId,
          shareCode: shareCode.trim(),
          reservationId: decoded.reservationId,
          tvPort: decoded.tvPort,
          submittedBy: auth.steamId,
          status: "queued_for_telemetry",
          updatedAt: new Date()
        },
        $setOnInsert: {
          createdAt: new Date()
        }
      },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      matchId: decoded.matchId,
      status: "queued_for_telemetry"
    });
  } catch (err: unknown) {
    console.error("[Match Sync Error]", err);
    return errorResponse("Could not queue this match. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}
