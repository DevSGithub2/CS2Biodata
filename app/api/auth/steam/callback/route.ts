// GET /api/auth/steam/callback?openid.*=...
// Steam redirects here after "Sign in through Steam". Verifies the login with Steam, saves the
// user in MongoDB, sets the signed session cookie and redirects to the user's profile page.
// On a failed or forged login it redirects to the home page with ?error=auth_failed.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { verifySteamLogin } from "@/lib/services/steam-openid";
import { fetchSteamProfileAndBans } from "@/lib/services/steam";
import { getAppBaseUrl, SITE_URL } from "@/lib/site";
import { setSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

// Name, avatar and profile link for the users collection. Sign-in still works if Steam's
// Web API is unavailable; the profile details are simply filled in on the next login.
async function loadSteamProfile(steamId: string) {
  const fallback = { personaName: "Steam User", avatar: "", profileUrl: `https://steamcommunity.com/profiles/${steamId}` };
  try {
    const profile = await fetchSteamProfileAndBans(steamId);
    if (!profile) return fallback;
    return { personaName: profile.personaName, avatar: profile.avatar, profileUrl: profile.profileUrl };
  } catch (err) {
    console.error("[Steam Login] Could not load profile details:", err);
    return fallback;
  }
}

async function saveUser(steamId: string) {
  const { personaName, avatar, profileUrl } = await loadSteamProfile(steamId);
  try {
    const client = await getMongoClient();
    await client.db("cs2biodata").collection("users").updateOne(
      { steamId },
      {
        $set: { steamId, personaName, avatar, profileUrl, lastLogin: new Date() },
        $setOnInsert: { createdAt: new Date(), hasAuthCode: false },
      },
      { upsert: true }
    );
  } catch (dbErr) {
    console.error("[Steam Login] Failed to save user in MongoDB:", dbErr);
  }
}

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "auth");
  if (limited) return limited;

  const baseUrl = getAppBaseUrl(req.headers.get("host"));
  // getAppBaseUrl only returns something other than the public site on localhost.
  const isLocal = baseUrl !== SITE_URL;

  let steamId: string | null = null;
  try {
    steamId = await verifySteamLogin(req.nextUrl.searchParams, baseUrl);
  } catch (err) {
    console.error("[Steam Login] Verification request failed:", err);
  }

  if (!steamId) {
    return NextResponse.redirect(new URL("/?error=auth_failed", baseUrl));
  }

  await saveUser(steamId);

  const response = NextResponse.redirect(new URL(`/player/${steamId}`, baseUrl));

  setSessionCookie(response, steamId, isLocal);

  return response;
}
