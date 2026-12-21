import { describe, expect, it } from "vitest";
import { buildCompareRows, pickWinner } from "@/lib/compareStats";
import type { ComparePlayer } from "@/types/compare";

function makePlayer(overrides: Partial<ComparePlayer>): ComparePlayer {
  return {
    steamId64: "76561198000000001",
    name: "Player",
    avatar: "",
    profileUrl: "",
    isBanned: false,
    premierRating: null,
    faceitLevel: null,
    faceitElo: null,
    kdRatio: null,
    winRate: null,
    hoursPlayed: null,
    recentForm: [],
    ...overrides,
  };
}

describe("pickWinner", () => {
  it("picks the higher value", () => {
    expect(pickWinner(20000, 15000)).toBe("a");
    expect(pickWinner(0.9, 1.1)).toBe("b");
  });

  it("calls equal values a tie, including 0 vs 0", () => {
    expect(pickWinner(50, 50)).toBe("tie");
    expect(pickWinner(0, 0)).toBe("tie");
  });

  it("gives no winner when either side has no data", () => {
    expect(pickWinner(null, 100)).toBeNull();
    expect(pickWinner(100, null)).toBeNull();
    expect(pickWinner(null, null)).toBeNull();
  });
});

describe("buildCompareRows", () => {
  const alice = makePlayer({
    premierRating: 18500,
    faceitElo: 2100,
    faceitLevel: 10,
    kdRatio: 1.25,
    winRate: 55,
    hoursPlayed: 3000,
    recentForm: ["W", "W", "L", "W", "L"],
  });
  const bob = makePlayer({ premierRating: 21000, hoursPlayed: 3000, recentForm: ["L", "L"] });

  it("returns the seven stats in a fixed order", () => {
    expect(buildCompareRows(alice, bob).map((row) => row.key)).toEqual([
      "premierRating",
      "faceitElo",
      "faceitLevel",
      "kdRatio",
      "winRate",
      "hoursPlayed",
      "recentWins",
    ]);
  });

  it("marks the better player per row, and no winner where data is missing", () => {
    const winners = Object.fromEntries(buildCompareRows(alice, bob).map((row) => [row.key, row.winner]));
    expect(winners).toEqual({
      premierRating: "b",
      faceitElo: null, // Bob has no FACEIT data, so nobody "wins" it
      faceitLevel: null,
      kdRatio: null,
      winRate: null,
      hoursPlayed: "tie",
      recentWins: "a", // 3 wins vs 0
    });
  });

  it("counts recent wins, and shows no value without recent matches", () => {
    const [aliceRecent] = buildCompareRows(alice, makePlayer({})).filter((row) => row.key === "recentWins");
    expect(aliceRecent).toMatchObject({ a: 3, b: null, winner: null });
  });
});
