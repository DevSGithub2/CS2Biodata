import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getSessionSteamId } from "@/lib/session";

// Steam accounts allowed to open admin pages. A SteamID64 is public information, so it is
// safe in code; the protection comes from the signed session cookie proving who you are.
const ADMIN_STEAM_IDS = new Set(["76561198877011661"]);

export function isAdminSteamId(steamId: string | null): boolean {
  return steamId !== null && ADMIN_STEAM_IDS.has(steamId);
}

/**
 * Call at the top of every admin page. Anyone who is not a signed-in admin gets a plain 404,
 * so the page doesn't even reveal that it exists. Returns the admin's SteamID64.
 */
export async function requireAdmin(): Promise<string> {
  const steamId = getSessionSteamId(await cookies());
  if (!steamId || !isAdminSteamId(steamId)) notFound();
  return steamId;
}
