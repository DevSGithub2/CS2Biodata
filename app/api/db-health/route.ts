// GET /api/db-health
// Admin-only check that MongoDB is reachable: 200 { status: "connected" } or 503.
// Anyone else gets a 404, so the route doesn't reveal anything about the infrastructure.
import { NextRequest } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { getSessionSteamId } from "@/lib/session";
import { isAdminSteamId } from "@/lib/admin";
import { successResponse, errorResponse } from "@/lib/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isAdminSteamId(getSessionSteamId(req.cookies))) {
    return errorResponse("Not found", 404, "NOT_FOUND");
  }

  try {
    const client = await getMongoClient();
    await client.db("cs2biodata").command({ ping: 1 });
    return successResponse({ status: "connected" });
  } catch (error: unknown) {
    console.error("[DB Health] Ping failed:", error);
    return errorResponse("Database is not reachable.", 503, "DB_UNAVAILABLE");
  }
}
