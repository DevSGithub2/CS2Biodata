// GET /api/auth/session
// Tells the Navbar who is signed in. Checks the Steam session cookie (lib/session.ts) first,
// then the Better Auth email session. Returns
// { success: true, data: { authenticated, user: { provider, steamId?, personaName, avatar? } } }.
import { NextRequest } from "next/server";
import { successResponse } from "@/lib/apiResponse";
import { getAuth } from "@/lib/auth";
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
      provider: "steam",
      steamId,
      personaName: typeof user?.personaName === "string" ? user.personaName : "Steam User",
      avatar: typeof user?.avatar === "string" ? user.avatar : undefined,
    };
  } catch (err) {
    console.error("[Session] Could not load user profile:", err);
    return { provider: "steam", steamId, personaName: "Steam User" };
  }
}

async function loadEmailUser(req: NextRequest): Promise<SessionUser | null> {
  try {
    const session = await getAuth().api.getSession({ headers: req.headers });
    if (!session) return null;
    return {
      provider: "email",
      personaName: session.user.name || "Player",
      avatar: session.user.image ?? undefined,
    };
  } catch (err) {
    // A database problem shouldn't break the Navbar: show the user as signed out.
    console.error("[Session] Could not read the email session:", err);
    return null;
  }
}

export async function GET(req: NextRequest) {
  const steamId = getSessionSteamId(req.cookies);
  const user = steamId ? await loadSteamUser(steamId) : await loadEmailUser(req);
  return successResponse({ authenticated: user !== null, user }, 200, NO_CACHE_HEADERS);
}
