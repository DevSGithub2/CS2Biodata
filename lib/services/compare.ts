import { optionalEnv } from "@/lib/env";
import { SteamIdSchema } from "@/lib/schemas";
import { buildCompareRows } from "@/lib/compareStats";
import { fetchFaceitStats } from "@/lib/services/faceit";
import { findStoredPlayerRank } from "@/lib/services/playerRanks";
import {
  fetchSteamProfileAndBans,
  getPlayerExtraSteamTelemetry,
  resolveToSteamId64,
} from "@/lib/services/steam";
import type { ComparePlayer, CompareResult, MatchResult } from "@/types/compare";

// Builds the side-by-side comparison from the same functions the player page uses, but
// only the light ones (no friends audit, inventory or prices), so a comparison stays fast.

const RECENT_MATCHES = 5;

type FaceitStats = NonNullable<Awaited<ReturnType<typeof fetchFaceitStats>>>;

// A stat the service flagged as placeholder becomes null, so it can't "win" a comparison.
function verifiedNumber(value: unknown, isReal: boolean): number | null {
  if (!isReal) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function faceitNumbers(faceit: FaceitStats | null) {
  if (!faceit) return { faceitLevel: null, faceitElo: null, kdRatio: null, winRate: null, recentForm: [] };
  const { verified } = faceit;
  const recentForm: MatchResult[] = verified.recentForm
    ? faceit.matches.slice(0, RECENT_MATCHES).map((match) => (match.isWin ? "W" : "L"))
    : [];
  return {
    faceitLevel: verifiedNumber(faceit.skillLevel, verified.skillLevel),
    faceitElo: verifiedNumber(faceit.elo, verified.elo),
    kdRatio: verifiedNumber(faceit.lifetime.kdRatio, verified.kdRatio),
    winRate: verifiedNumber(faceit.lifetime.winRate, verified.winRate),
    recentForm,
  };
}

// Optional extras must not break the comparison: log the problem and show "no data".
async function orNull<T>(promise: Promise<T>, label: string): Promise<T | null> {
  try {
    return await promise;
  } catch (err) {
    console.error(`[Compare] ${label} failed:`, err);
    return null;
  }
}

/**
 * Loads one player for the comparison from a SteamID64, vanity name or profile URL.
 * Returns null when no Steam account matches. Throws SteamApiError if Steam is down.
 */
export async function loadComparePlayer(query: string): Promise<ComparePlayer | null> {
  const steamId64 = await resolveToSteamId64(query);
  if (!SteamIdSchema.safeParse(steamId64).success) return null;

  const steamApiKey = optionalEnv("STEAM_API_KEY");
  const [profile, faceit, extras, rank] = await Promise.all([
    fetchSteamProfileAndBans(steamId64),
    orNull(fetchFaceitStats(steamId64), "FACEIT"),
    steamApiKey ? orNull(getPlayerExtraSteamTelemetry(steamId64, steamApiKey), "Steam playtime") : null,
    orNull(findStoredPlayerRank(steamId64), "Premier rank"),
  ]);
  if (!profile) return null;

  const premierRating = Number(rank?.premier?.activeSeason?.rating ?? rank?.premierRating ?? 0);

  return {
    steamId64,
    name: profile.personaName,
    avatar: profile.avatar,
    profileUrl: profile.profileUrl,
    isBanned: profile.bans.hasBan,
    premierRating: premierRating > 0 ? premierRating : null,
    hoursPlayed: extras?.playtimeHours ?? null,
    ...faceitNumbers(faceit),
  };
}

export type CompareOutcome =
  | { result: CompareResult }
  | { notFound: ("a" | "b")[] };

/** Loads both players in parallel and compares them. Throws SteamApiError if Steam is down. */
export async function comparePlayers(queryA: string, queryB: string): Promise<CompareOutcome> {
  const [a, b] = await Promise.all([loadComparePlayer(queryA), loadComparePlayer(queryB)]);
  if (!a || !b) {
    return { notFound: [...(a ? [] : ["a" as const]), ...(b ? [] : ["b" as const])] };
  }
  return { result: { a, b, rows: buildCompareRows(a, b) } };
}
