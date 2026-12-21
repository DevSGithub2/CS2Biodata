// Stats for the Overview tab (/api/player/stats): level, Elo and lifetime stats from the
// player's FACEIT profile, plus ADR and form from their recent FACEIT matches.
import { fetchFaceitStats } from "@/lib/services/faceit";

export interface FaceitAdr {
  adr: number;
  // How many recent matches the average covers; null for FACEIT's lifetime ADR.
  matches: number | null;
}

export interface FaceitOverview {
  nickname: string | null;
  level: number | null;
  elo: number | null;
  matches: number | null;
  winRate: number | null;
  kdRatio: number | null;
  headshotPct: number | null;
  // Average ADR of the recent matches (FACEIT has no lifetime ADR).
  adr: FaceitAdr | null;
  // Newest first, e.g. ["W", "L", "W"].
  recentForm: ("W" | "L")[];
}

export interface CombatStatsResult {
  // null when the player has no FACEIT CS2 profile.
  faceit: FaceitOverview | null;
}

const RECENT_FORM_LENGTH = 5;

// FACEIT sends some numbers as strings ("57"); anything that isn't a number becomes null.
function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

const roundTo = (value: number, digits: number): number => Number(value.toFixed(digits));

/** Average ADR over the FACEIT matches that have one. */
export function averageAdr(matches: { adr: number | null }[]): FaceitAdr | null {
  const values = matches.map((m) => m.adr).filter((adr): adr is number => typeof adr === "number");
  if (values.length === 0) return null;
  const total = values.reduce((sum, adr) => sum + adr, 0);
  return { adr: roundTo(total / values.length, 1), matches: values.length };
}

type FaceitStats = NonNullable<Awaited<ReturnType<typeof fetchFaceitStats>>>;

/** The FACEIT numbers the Overview shows, from the FACEIT service result. */
export function toFaceitOverview(faceit: FaceitStats): FaceitOverview {
  return {
    nickname: faceit.nickname ?? null,
    level: faceit.skillLevel,
    elo: faceit.elo,
    matches: toNumberOrNull(faceit.lifetime.matches),
    winRate: toNumberOrNull(faceit.lifetime.winRate),
    kdRatio: toNumberOrNull(faceit.lifetime.kdRatio),
    headshotPct: toNumberOrNull(faceit.lifetime.headshots),
    // Lifetime ADR when FACEIT sends it, otherwise the average of the recent matches.
    adr: faceit.lifetime.adr != null ? { adr: faceit.lifetime.adr, matches: null } : averageAdr(faceit.matches),
    recentForm: faceit.matches.slice(0, RECENT_FORM_LENGTH).map((m) => (m.isWin ? "W" : "L")),
  };
}

export async function getCombatStats(steamId64: string): Promise<CombatStatsResult> {
  const faceit = await fetchFaceitStats(steamId64);
  return { faceit: faceit ? toFaceitOverview(faceit) : null };
}
