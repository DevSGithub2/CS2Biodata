// POST /api/auth/signout
// Clears the Steam session cookie, then redirects to the home page.
// POST only (from the Navbar form), so another site can't sign users out with a simple link or image.
import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/session";
import { getAppBaseUrl, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const baseUrl = getAppBaseUrl(req.headers.get("host"));

  // 303 makes the browser follow the redirect with GET instead of re-sending the POST.
  const response = NextResponse.redirect(new URL("/", baseUrl), 303);
  clearSessionCookie(response, baseUrl !== SITE_URL);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
