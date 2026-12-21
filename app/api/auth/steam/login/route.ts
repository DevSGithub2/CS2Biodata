// GET /api/auth/steam/login
// Starts "Sign in through Steam": redirects the browser to Steam's OpenID login page,
// which sends the user back to /api/auth/steam/callback.
import { NextRequest, NextResponse } from "next/server";
import { buildSteamLoginUrl } from "@/lib/services/steam-openid";
import { getAppBaseUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return NextResponse.redirect(buildSteamLoginUrl(getAppBaseUrl(req.headers.get("host"))));
}
