import { SteamOpenIdCallbackSchema } from "@/lib/schemas";

// "Sign in through Steam" uses OpenID 2.0. Steam sends the user back to our callback with
// openid.* query parameters. Those parameters arrive through the user's browser, so they can
// be typed by hand: we only trust them after Steam itself confirms them (check_authentication).

const STEAM_OPENID_ENDPOINT = "https://steamcommunity.com/openid/login";
const OPENID_NS = "http://specs.openid.net/auth/2.0";
const CLAIMED_ID_PATTERN = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/;
// A real login reaches the callback within seconds; an old response is likely being replayed.
const MAX_RESPONSE_AGE_MS = 5 * 60 * 1000;

export const STEAM_CALLBACK_PATH = "/api/auth/steam/callback";

export function buildSteamLoginUrl(baseUrl: string): string {
  const params = new URLSearchParams({
    "openid.ns": OPENID_NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": `${baseUrl}${STEAM_CALLBACK_PATH}`,
    "openid.realm": `${baseUrl}/`,
    "openid.identity": `${OPENID_NS}/identifier_select`,
    "openid.claimed_id": `${OPENID_NS}/identifier_select`,
  });
  return `${STEAM_OPENID_ENDPOINT}?${params.toString()}`;
}

// response_nonce starts with the UTC time Steam created it, e.g. "2026-12-15T04:13:00Z3kd...".
function isNonceFresh(nonce: string, now = Date.now()): boolean {
  const issuedAt = Date.parse(nonce.slice(0, 20));
  if (Number.isNaN(issuedAt)) return false;
  const age = now - issuedAt;
  return age >= -60_000 && age <= MAX_RESPONSE_AGE_MS;
}

// Asks Steam whether it really signed these parameters. Steam answers with plain text that
// contains "is_valid:true" only for a genuine, unused login response.
async function confirmWithSteam(openIdParams: URLSearchParams): Promise<boolean> {
  const body = new URLSearchParams(openIdParams);
  body.set("openid.mode", "check_authentication");

  const res = await fetch(STEAM_OPENID_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    cache: "no-store",
  });
  if (!res.ok) return false;

  const text = await res.text();
  return /^is_valid\s*:\s*true$/m.test(text);
}

/**
 * Verifies the query string Steam sent to our callback.
 * Returns the signed-in SteamID64, or null if the login is not genuine.
 */
export async function verifySteamLogin(searchParams: URLSearchParams, baseUrl: string): Promise<string | null> {
  const openIdParams = new URLSearchParams();
  searchParams.forEach((value, key) => {
    if (key.startsWith("openid.")) openIdParams.set(key, value);
  });

  const parsed = SteamOpenIdCallbackSchema.safeParse(Object.fromEntries(openIdParams));
  if (!parsed.success) return null;
  const fields = parsed.data;

  // The response must be from Steam, for our callback, about one Steam account, and recent.
  if (fields["openid.op_endpoint"] !== STEAM_OPENID_ENDPOINT) return null;
  if (!fields["openid.return_to"].startsWith(`${baseUrl}${STEAM_CALLBACK_PATH}`)) return null;
  if (fields["openid.identity"] !== fields["openid.claimed_id"]) return null;
  const match = fields["openid.claimed_id"].match(CLAIMED_ID_PATTERN);
  if (!match) return null;
  if (!isNonceFresh(fields["openid.response_nonce"])) return null;

  // The signature must also cover the fields we rely on, or they could be swapped after signing.
  const signedFields = fields["openid.signed"].split(",");
  for (const required of ["claimed_id", "identity", "return_to", "response_nonce", "op_endpoint"]) {
    if (!signedFields.includes(required)) return null;
  }

  const isGenuine = await confirmWithSteam(openIdParams);
  return isGenuine ? match[1] : null;
}
