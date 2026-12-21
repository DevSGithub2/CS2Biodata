import type { NextResponse } from "next/server";
import { errorResponse } from "@/lib/apiResponse";
import { getSessionSteamId } from "@/lib/session";

// Guard for API routes that change a user's data (match codes, crawls, submitted matches).
// The SteamID always comes from the signed session cookie, never from the request body,
// so nobody can act on another person's account by sending a different SteamID.

type CookieReader = Parameters<typeof getSessionSteamId>[0];

// Callers check `"response" in auth`: that narrows the type even though the project's
// tsconfig has strict mode off (which disables narrowing on true/false fields).
export type AccountWriteAuth = { steamId: string } | { response: NextResponse };

/**
 * @param claimedSteamId Optional SteamID the client sent. It is never trusted; if present
 *   it must match the session, so a request aimed at someone else fails loudly (403).
 */
export function authorizeAccountWrite(cookies: CookieReader, claimedSteamId?: string | null): AccountWriteAuth {
  const steamId = getSessionSteamId(cookies);
  if (!steamId) {
    return { response: errorResponse("Sign in with Steam to do this.", 401, "UNAUTHENTICATED") };
  }
  if (claimedSteamId && claimedSteamId !== steamId) {
    return { response: errorResponse("You can only change your own account.", 403, "FORBIDDEN") };
  }
  return { steamId };
}
