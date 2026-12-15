// GET /api/auth/session
// Tells the Navbar who is signed in. Reads the signed session cookie (lib/session.ts) and
// returns { authenticated, user: { steamId, personaName, avatar } }, or authenticated: false.
import { NextRequest, NextResponse } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { getSessionSteamId } from "@/lib/session";
import type { SessionUser } from "@/types/api";

export const dynamic = "force-dynamic";

// Per-user data: never let a browser or CDN cache it.
const NO_CACHE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

async function loadSessionUser(steamId: string): Promise<SessionUser> {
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
  if (!steamId) {
    return NextResponse.json({ authenticated: false, user: null }, { headers: NO_CACHE_HEADERS });
  }

  const user = await loadSessionUser(steamId);
  return NextResponse.json({ authenticated: true, user }, { headers: NO_CACHE_HEADERS });
}
