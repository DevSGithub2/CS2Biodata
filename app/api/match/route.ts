// GET  /api/match?shareCode=...  Reads one queued match by its share code.
// POST /api/match  { shareCode }  Queues a match share code for download, recorded under the
//   signed-in user (401 if signed out, 400 for an invalid code).
// Note: this route still uses its own MongoDB client and the separate "cs2pulse" database;
// that is part of the match-history rework planned for the end of the project.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { MongoClient } from "mongodb";
import { requireEnv } from "@/lib/env";
import { authorizeAccountWrite } from "@/lib/apiAuth";
import { errorResponse } from "@/lib/apiResponse";
import { ShareCodeBodySchema } from "@/lib/schemas";

let client: MongoClient | null = null;
async function getDb() {
  if (!client) {
    client = new MongoClient(requireEnv("MONGODB_URI"));
    await client.connect();
  }
  return client.db("cs2pulse");
}

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  try {
    const { searchParams } = new URL(req.url);
    const shareCode = searchParams.get("shareCode");

    if (!shareCode) {
      return NextResponse.json({ success: false, error: "shareCode is required" }, { status: 400 });
    }

    const db = await getDb();
    const match = await db.collection("matches").findOne({ shareCode });

    if (!match) {
      return NextResponse.json({ success: false, error: "Match not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      match: {
        shareCode: match.shareCode,
        status: match.status || "indexed",
        scoreboard: match.scoreboard || [],
        players: match.players || [],
        createdAt: match.createdAt,
        parsedAt: match.parsedAt || null,
      },
    });
  } catch (err) {
    console.error("[Match API Error]", err);
    return errorResponse("Something went wrong. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}

export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "write");
  if (limited) return limited;

  try {
    const body = ShareCodeBodySchema.safeParse(await req.json().catch(() => null));
    if (!body.success) {
      return errorResponse(body.error.issues[0]?.message ?? "Invalid request body", 400, "VALIDATION_ERROR");
    }

    // Only signed-in users can queue matches, and they are recorded under their own SteamID.
    const auth = authorizeAccountWrite(req.cookies, body.data.steamId64 ?? body.data.steamId);
    if ("response" in auth) return auth.response;

    const cleanCode = body.data.shareCode;
    const db = await getDb();

    await db.collection("matches").updateOne(
      { shareCode: cleanCode },
      {
        $setOnInsert: {
          shareCode: cleanCode,
          status: "pending_download",
          discoveredFromSteamId: auth.steamId,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({ success: true, shareCode: cleanCode });
  } catch (err) {
    console.error("[Match API Error]", err);
    return errorResponse("Something went wrong. Please try again.", 500, "INTERNAL_SERVER_ERROR");
  }
}
