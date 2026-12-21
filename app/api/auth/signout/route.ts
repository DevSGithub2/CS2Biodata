// POST /api/auth/signout
// Signs the user out of both sign-in methods (Steam cookie and Better Auth email session),
// then redirects to the home page.
// POST only (from the Navbar form), so another site can't sign users out with a simple link or image.
import { NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { clearSessionCookie } from "@/lib/session";
import { getAppBaseUrl, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

// Ends the Better Auth session (deletes it in the database) and returns the cookies that
// clear it in the browser. Returns none when the user wasn't signed in by email.
async function signOutOfBetterAuth(req: NextRequest): Promise<string[]> {
  try {
    const { headers } = await getAuth().api.signOut({ headers: req.headers, returnHeaders: true });
    return headers.getSetCookie();
  } catch (err) {
    console.error("[Signout] Could not end the email session:", err);
    return [];
  }
}

export async function POST(req: NextRequest) {
  const baseUrl = getAppBaseUrl(req.nextUrl);
  const betterAuthCookies = await signOutOfBetterAuth(req);

  // 303 makes the browser follow the redirect with GET instead of re-sending the POST.
  const response = NextResponse.redirect(new URL("/", baseUrl), 303);
  clearSessionCookie(response, baseUrl !== SITE_URL);
  for (const cookie of betterAuthCookies) response.headers.append("Set-Cookie", cookie);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
