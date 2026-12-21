import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchFaceitStats, readMapStats, readPlayerScore } from "@/lib/services/faceit";
import { getFaceitLevelProgress, getFaceitLevelRanges } from "@/lib/cs2-assets";
import { formatFullDate, formatMatchDayAndTime } from "@/lib/formatDate";

const STEAM_ID = "76561198034202275";
const MATCH_ID = "1-1caca4c0-0e87-4215-953f-981a8d44915f";

// Shaped like FACEIT's real responses (checked against the live API on 2026-12-21).
const PROFILE = {
  player_id: "player-1",
  nickname: "tester",
  activated_at: "2013-07-27T10:56:01Z",
  games: { cs2: { faceit_elo: 3669, skill_level: 10, region: "EU" } },
};
const MATCH_ITEM = {
  stats: {
    "Match Id": MATCH_ID,
    "Match Finished At": Date.UTC(2026, 11, 19, 12, 30),
    "Created At": "2026-12-19T11:50:00.000Z",
    Map: "de_dust2",
    Result: "1",
    Score: "16 / 13",
    Kills: "39",
    Deaths: "16",
    Assists: "4",
    "Headshots %": "44",
    ADR: "124.5",
    "K/R Ratio": "1.34",
  },
};

function mockFaceit(matchItems: object[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const body = url.includes("/games/cs2/stats")
        ? { items: matchItems }
        : url.includes("/stats/cs2")
          ? { lifetime: {} }
          : PROFILE;
      return new Response(JSON.stringify(body), { status: 200 });
    })
  );
}

describe("fetchFaceitStats match list", () => {
  beforeEach(() => {
    vi.stubEnv("FACEIT_API_KEY", "test-only-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("uses the real match id and finish time instead of a counter and today's date", async () => {
    mockFaceit([MATCH_ITEM]);
    const data = await fetchFaceitStats(STEAM_ID);
    const match = data?.matches[0];
    expect(match?.id).toBe(MATCH_ID);
    expect(match?.finishedAt).toBe("2026-12-19T12:30:00.000Z");
    expect(match?.hsPercent).toBe(44);
  });

  it("does not invent a per-match Elo", async () => {
    mockFaceit([MATCH_ITEM]);
    const match = (await fetchFaceitStats(STEAM_ID))?.matches[0];
    expect(match).not.toHaveProperty("elo");
    expect(match).not.toHaveProperty("eloChange");
  });

  it("falls back to Created At, and to null rather than a fake date", async () => {
    const withoutFinish: Record<string, unknown> = { ...MATCH_ITEM.stats };
    delete withoutFinish["Match Finished At"];
    const withoutAnyDate = { ...withoutFinish };
    delete withoutAnyDate["Created At"];
    mockFaceit([{ stats: withoutFinish }, { stats: withoutAnyDate }]);
    const matches = (await fetchFaceitStats(STEAM_ID))?.matches ?? [];
    expect(matches[0].finishedAt).toBe("2026-12-19T11:50:00.000Z");
    expect(matches[1].finishedAt).toBeNull();
  });

  it("returns null instead of invented numbers when FACEIT sends nothing", async () => {
    mockFaceit([{ stats: { "Match Id": MATCH_ID, Result: "0" } }]);
    const data = await fetchFaceitStats(STEAM_ID);
    expect(data?.lifetime).toEqual({
      matches: null,
      winRate: null,
      kdRatio: null,
      headshots: null,
      clutch1v1Percent: null,
      clutch1v2Percent: null,
      utilityDamagePerRound: null,
      adr: null,
      wins: null,
      longestWinStreak: null,
      currentWinStreak: null,
      entrySuccessPercent: null,
      flashSuccessPercent: null,
    });
    expect(data?.maps).toEqual([]);
    expect(data?.matches[0]).toMatchObject({ score: null, krRatio: null, mvps: null, adr: null, map: "Unknown" });
  });

  it("passes on the FACEIT registration date", async () => {
    mockFaceit([]);
    expect((await fetchFaceitStats(STEAM_ID))?.activated_at).toBe("2013-07-27T10:56:01Z");
  });
});

describe("match date formatting", () => {
  it("formats a full date and returns null for missing or broken dates", () => {
    // Midday UTC, so the calendar day is the same in every time zone.
    expect(formatFullDate("2026-12-19T12:00:00.000Z")).toBe("Dec 19, 2026");
    expect(formatFullDate(null)).toBeNull();
    expect(formatFullDate("not a date")).toBeNull();
    expect(formatMatchDayAndTime(undefined)).toBeNull();
    expect(formatMatchDayAndTime("2026-12-19T12:00:00.000Z")?.day).toBe("Sat, Dec 19");
  });
});

describe("readPlayerScore", () => {
  it("puts the player's own rounds first using Final Score", () => {
    // FACEIT lists teams in match order: this 13-6 win arrives as "6 / 13".
    expect(readPlayerScore({ Score: "6 / 13", "Final Score": "13", Result: "1" })).toEqual({ own: 13, enemy: 6 });
    expect(readPlayerScore({ Score: "13 / 10", "Final Score": "10", Result: "0" })).toEqual({ own: 10, enemy: 13 });
  });

  it("falls back to the result when Final Score is missing", () => {
    expect(readPlayerScore({ Score: "8 / 13", Result: "1" })).toEqual({ own: 13, enemy: 8 });
    expect(readPlayerScore({ Score: "13 / 8", Result: "0" })).toEqual({ own: 8, enemy: 13 });
  });

  it("returns null when there is no usable score", () => {
    expect(readPlayerScore({})).toBeNull();
  });
});

describe("readMapStats", () => {
  it("keeps 5v5 map segments with matches, most played first", () => {
    const maps = readMapStats([
      { type: "Map", mode: "5v5", label: "Inferno", img_regular: "https://img/inferno", stats: { Matches: "19", Wins: "11", "Win Rate %": "58", "Average K/D Ratio": "1.2", ADR: "96.67" } },
      { type: "Map", mode: "5v5", label: "Mirage", stats: { Matches: "31", "Win Rate %": "55" } },
      { type: "Map", mode: "2v2", label: "Shortdust", stats: { Matches: "4" } },
      { type: "Map", mode: "5v5", label: "Train", stats: { Matches: "0" } },
    ]);
    expect(maps.map((m) => m.map)).toEqual(["Mirage", "Inferno"]);
    expect(maps[1]).toEqual({ map: "Inferno", matches: 19, wins: 11, winRate: 58, kdRatio: 1.2, adr: 96.67, image: "https://img/inferno" });
  });
});

describe("getFaceitLevelProgress", () => {
  it("shows how much Elo the next level needs", () => {
    expect(getFaceitLevelProgress(1497)).toEqual({ level: 7, nextLevelElo: 1531, pointsToNext: 34, percent: 81 });
    expect(getFaceitLevelProgress(3669)).toMatchObject({ level: 10, pointsToNext: null, percent: 100 });
    expect(getFaceitLevelProgress(100)).toMatchObject({ level: 1, nextLevelElo: 501 });
  });
});

describe("getFaceitLevelRanges", () => {
  it("covers levels 1–10 with no gaps", () => {
    const ranges = getFaceitLevelRanges();
    expect(ranges).toHaveLength(10);
    expect(ranges[0]).toEqual({ level: 1, minElo: 0, maxElo: 500 });
    expect(ranges[9]).toEqual({ level: 10, minElo: 2001, maxElo: null });
    ranges.slice(1).forEach((range, i) => expect(range.minElo).toBe((ranges[i].maxElo ?? 0) + 1));
  });
});
