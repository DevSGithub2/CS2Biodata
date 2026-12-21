import { describe, expect, it } from "vitest";
import { averageAdr, toFaceitOverview } from "@/lib/services/combatStats";

describe("averageAdr", () => {
  it("averages only matches that have an ADR", () => {
    expect(averageAdr([{ adr: 80 }, { adr: null }, { adr: 100.5 }])).toEqual({ adr: 90.3, matches: 2 });
  });

  it("returns null without any ADR", () => {
    expect(averageAdr([{ adr: null }])).toBeNull();
  });
});

describe("toFaceitOverview", () => {
  it("turns FACEIT strings into numbers and builds the recent form", () => {
    const match = (isWin: boolean, adr: number | null) => ({ isWin, adr });
    const overview = toFaceitOverview({
      nickname: "DevS",
      skillLevel: 7,
      elo: 1497,
      lifetime: { matches: 103, winRate: "57", kdRatio: 1.17, headshots: "54" },
      matches: [match(true, 90), match(false, null), match(true, 80), match(true, 70), match(false, 60), match(true, 50)],
    } as unknown as Parameters<typeof toFaceitOverview>[0]);

    expect(overview).toEqual({
      nickname: "DevS",
      level: 7,
      elo: 1497,
      matches: 103,
      winRate: 57,
      kdRatio: 1.17,
      headshotPct: 54,
      adr: { adr: 70, matches: 5 },
      recentForm: ["W", "L", "W", "W", "L"],
    });
  });
});
