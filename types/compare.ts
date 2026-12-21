// Types for the compare feature (/compare and /api/compare).

export type MatchResult = "W" | "L";

// One player's numbers for the comparison. null means "no real data" (private profile,
// no FACEIT account, never synced with the GC bot...), never a made-up value.
export interface ComparePlayer {
  steamId64: string;
  name: string;
  avatar: string;
  profileUrl: string;
  isBanned: boolean; // VAC or game ban on record
  premierRating: number | null;
  faceitLevel: number | null;
  faceitElo: number | null;
  kdRatio: number | null; // FACEIT lifetime average
  winRate: number | null; // FACEIT lifetime, in percent
  hoursPlayed: number | null; // CS2 playtime from Steam
  recentForm: MatchResult[]; // last FACEIT matches, newest first (max 5)
}

export type CompareStatKey =
  | "premierRating"
  | "faceitElo"
  | "faceitLevel"
  | "kdRatio"
  | "winRate"
  | "hoursPlayed"
  | "recentWins";

// "a" or "b" is better, "tie" if equal, null if either side has no data.
export type CompareWinner = "a" | "b" | "tie" | null;

export interface CompareRow {
  key: CompareStatKey;
  label: string;
  a: number | null;
  b: number | null;
  winner: CompareWinner;
}

export interface CompareResult {
  a: ComparePlayer;
  b: ComparePlayer;
  rows: CompareRow[];
}
