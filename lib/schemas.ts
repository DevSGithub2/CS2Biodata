import { z } from 'zod';

export const SteamIdSchema = z.string().trim().regex(/^\d{17}$/, 'Must be a valid 17-digit SteamID64');

// What a user types to find a player: a SteamID64, vanity name or Steam profile URL.
// The length cap stops huge strings from being forwarded to the Steam API (real inputs are < 100 chars).
export const PlayerLookupQuerySchema = z
  .string()
  .trim()
  .min(1, 'Enter a SteamID64, vanity name or Steam profile URL.')
  .max(200, 'That search is too long for a SteamID, vanity name or profile URL.');

// The two players of /compare?a=...&b=... (each a SteamID64, vanity name or profile URL).
export const CompareQuerySchema = z.object({
  a: PlayerLookupQuerySchema,
  b: PlayerLookupQuerySchema,
});

// Steam match history authentication code, e.g. "AAAA-AAAAA-AAAA".
const AuthCodeSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4}-[A-Z0-9]{5}-[A-Z0-9]{4}$/, 'Invalid authentication code format');
// CS2 match share code, e.g. "CSGO-xxxxx-xxxxx-xxxxx-xxxxx-xxxxx".
const ShareCodeSchema = z.string().trim().regex(/^CSGO(-[A-Za-z0-9]{5}){5}$/, 'Invalid match share code format');

// Body of POST /api/valve/sync. steamId is optional and only compared with the session.
export const ValveLinkSchema = z.object({
  steamId: z.string().trim().optional(),
  authCode: AuthCodeSchema,
  shareCode: z.union([ShareCodeSchema, z.literal('')]).optional(),
});

// Body of POST /api/valve/sync-history.
export const ValveHistorySyncSchema = z.object({
  steamId: z.string().trim().optional(),
  authCode: AuthCodeSchema,
  knownCode: ShareCodeSchema,
});

// Body of POST /api/valve/crawl, /api/matches/sync and /api/match (all optional fields).
export const OptionalSteamIdBodySchema = z.object({
  steamId: z.string().trim().optional(),
  steamId64: z.string().trim().optional(),
});

export const ShareCodeBodySchema = OptionalSteamIdBodySchema.extend({
  shareCode: ShareCodeSchema,
});

// Fields Steam sends to /api/auth/steam/callback after "Sign in through Steam" (OpenID 2.0).
// Only the shape is checked here; lib/services/steam-openid.ts checks the values with Steam.
export const SteamOpenIdCallbackSchema = z.object({
  'openid.ns': z.literal('http://specs.openid.net/auth/2.0'),
  'openid.mode': z.literal('id_res'),
  'openid.op_endpoint': z.string(),
  'openid.claimed_id': z.string(),
  'openid.identity': z.string(),
  'openid.return_to': z.string(),
  'openid.response_nonce': z.string().min(20),
  'openid.assoc_handle': z.string(),
  'openid.signed': z.string(),
  'openid.sig': z.string(),
});
