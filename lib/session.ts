import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { requireEnv } from "@/lib/env";
import { SteamIdSchema } from "@/lib/schemas";
import { IS_PRODUCTION_SITE } from "@/lib/site";

// Signed session cookie. The value is "<payload>.<signature>":
//   payload   = base64url JSON { sid: SteamID64, exp: expiry in ms }
//   signature = HMAC-SHA256(payload, SESSION_SECRET)
// The browser can read and copy the cookie but cannot change the SteamID, because it
// would need SESSION_SECRET (server-only) to produce a matching signature.

// New name on purpose: old unsigned "cs2_session_steamid" cookies are simply ignored.
export const SESSION_COOKIE = "cs2_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
// Shared parent domain so the cookie works on both www.cs2biotdata.me and cs2biotdata.me.
const PRODUCTION_COOKIE_DOMAIN = ".cs2biotdata.me";

// Browsers reject a ".cs2biotdata.me" cookie on any other host (localhost or a test copy),
// so those get a cookie for their own host only.
function cookieDomain(isLocal: boolean): { domain?: string } {
  return !isLocal && IS_PRODUCTION_SITE ? { domain: PRODUCTION_COOKIE_DOMAIN } : {};
}

type SessionPayload = { sid: string; exp: number };

function sign(payload: string): string {
  return createHmac("sha256", requireEnv("SESSION_SECRET")).update(payload).digest("base64url");
}

export function createSessionToken(steamId: string, now = Date.now()): string {
  const payload: SessionPayload = { sid: steamId, exp: now + SESSION_MAX_AGE_SECONDS * 1000 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

/** Returns the SteamID64 inside a valid, unexpired token, otherwise null. */
export function verifySessionToken(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra !== undefined) return null;

  // timingSafeEqual compares in constant time, so response timing can't leak how many
  // characters of a guessed signature were right.
  const expected = Buffer.from(sign(encoded));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

  let payload: Partial<SessionPayload>;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof payload.exp !== "number" || payload.exp <= now) return null;

  const steamId = SteamIdSchema.safeParse(payload.sid);
  return steamId.success ? steamId.data : null;
}

// Accepts both `request.cookies` (route handlers) and `await cookies()` (server components).
type CookieReader = { get(name: string): { value: string } | undefined };

/** The signed-in user's SteamID64, or null when there is no valid session. */
export function getSessionSteamId(cookieStore: CookieReader): string | null {
  return verifySessionToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export function setSessionCookie(response: NextResponse, steamId: string, isLocal: boolean): void {
  response.cookies.set(SESSION_COOKIE, createSessionToken(steamId), {
    ...cookieDomain(isLocal),
    path: "/",
    httpOnly: true, // JavaScript in the page can't read it, which limits damage from XSS
    secure: !isLocal, // browsers reject Secure cookies over plain http on localhost
    sameSite: "lax", // not sent on cross-site POSTs, which blocks most CSRF
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

// Cookies from before signed sessions; cleared on sign-out so nothing stale is left behind.
const LEGACY_COOKIES = ["cs2_session_steamid"];

export function clearSessionCookie(response: NextResponse, isLocal: boolean): void {
  for (const name of [SESSION_COOKIE, ...LEGACY_COOKIES]) {
    // A cookie is only removed when name, path and domain match how it was set.
    response.cookies.set(name, "", {
      ...cookieDomain(isLocal),
      path: "/",
      httpOnly: true,
      secure: !isLocal,
      sameSite: "lax",
      maxAge: 0,
    });
  }
}
