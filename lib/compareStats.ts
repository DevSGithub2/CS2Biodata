import type { ComparePlayer, CompareRow, CompareStatKey, CompareWinner } from "@/types/compare";

// Pure helpers for the compare feature: no network or database, so they are easy to unit test.

// Higher is better for every stat we compare. A side without data never "wins".
export function pickWinner(a: number | null, b: number | null): CompareWinner {
  if (a === null || b === null) return null;
  if (a === b) return "tie";
  return a > b ? "a" : "b";
}

// Wins in the recent matches, or null when there is no recent match data to count.
function recentWins(player: ComparePlayer): number | null {
  if (player.recentForm.length === 0) return null;
  return player.recentForm.filter((result) => result === "W").length;
}

const STATS: { key: CompareStatKey; label: string; read: (player: ComparePlayer) => number | null }[] = [
  { key: "premierRating", label: "Premier rating", read: (p) => p.premierRating },
  { key: "faceitElo", label: "FACEIT Elo", read: (p) => p.faceitElo },
  { key: "faceitLevel", label: "FACEIT level", read: (p) => p.faceitLevel },
  { key: "kdRatio", label: "K/D ratio", read: (p) => p.kdRatio },
  { key: "winRate", label: "Win rate", read: (p) => p.winRate },
  { key: "hoursPlayed", label: "Hours played", read: (p) => p.hoursPlayed },
  { key: "recentWins", label: "Recent wins", read: recentWins },
];

export function buildCompareRows(a: ComparePlayer, b: ComparePlayer): CompareRow[] {
  return STATS.map(({ key, label, read }) => {
    const valueA = read(a);
    const valueB = read(b);
    return { key, label, a: valueA, b: valueB, winner: pickWinner(valueA, valueB) };
  });
}
