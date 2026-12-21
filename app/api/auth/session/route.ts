// GET /api/auth/session
// Tells the Navbar who is signed in, from the signed Steam session cookie (lib/session.ts). Returns
// { success: true, data: { authenticated, user: { steamId, personaName, avatar? } | null } }.
import { NextRequest } from "next/server";
import { successResponse } from "@/lib/apiResponse";
import { getMongoClient } from "@/lib/mongodb";
import { getSessionSteamId } from "@/lib/session";
import type { SessionUser } from "@/types/api";

export const dynamic = "force-dynamic";

// Per-user data: never let a browser or CDN cache it.
const NO_CACHE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

async function loadSteamUser(steamId: string): Promise<SessionUser> {
  try {
    const client = await getMongoClient();
    const user = await client.db("cs2biodata").collection("users").findOne({ steamId });
    // Only the fields the Navbar needs, not the whole database document.
    return {
      steamId,
      personaName: typeof user?.personaName === "string" ? user.personaName : "Steam User",
      avatar: typeof user?.avatar === "string" ? user.avatar : undefined,
    };
  } catch (err) {
    console.error("[Session] Could not load user profile:", err);
    return { steamId, personaName: "Steam User" };
  }
}

export async function GET(req: NextRequest) {
  const steamId = getSessionSteamId(req.cookies);
  const user = steamId ? await loadSteamUser(steamId) : null;
  return successResponse({ authenticated: user !== null, user }, 200, NO_CACHE_HEADERS);
}
