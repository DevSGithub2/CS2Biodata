import { describe, expect, it } from "vitest";
// The worker is plain Node (CommonJS), so its pure helpers are imported straight from workers/.
import gcProfile from "../workers/gcProfile.js";

const { accountIdToSteamId64, buildRankRecord, readCommendations, readPremier, readWingman } = gcProfile;

// What the Game Coordinator really sent for a rated player (numbers copied from a live answer).
const GC_PROFILE = {
  account_id: 916745933,
  ranking: null,
  rankings: [
    { rank_type_id: 7, rank_id: 0, wins: 29 },
    { rank_type_id: 11, rank_id: 21069, wins: 56 },
  ],
  commendation: { cmd_friendly: 369, cmd_teaching: 329, cmd_leader: 330 },
  player_level: 5,
  player_cur_xp: 327684992,
};

describe("accountIdToSteamId64", () => {
  it("adds the SteamID64 base to the 32-bit account id", () => {
    expect(accountIdToSteamId64(916745933)).toBe("76561198877011661");
  });
});

describe("readPremier / readWingman", () => {
  it("reads Premier from rank type 11 and Wingman from rank type 7", () => {
    expect(readPremier(GC_PROFILE)).toEqual({ rating: 21069, wins: 56 });
    expect(readWingman(GC_PROFILE)).toEqual({ rankId: 0, wins: 29 });
  });

  it("is 0 when the player has no Premier entry", () => {
    expect(readPremier({ rankings: [{ rank_type_id: 7, rank_id: 5, wins: 3 }] })).toEqual({ rating: 0, wins: 0 });
    expect(readPremier({})).toEqual({ rating: 0, wins: 0 });
  });
});

describe("readCommendations", () => {
  it("renames the GC fields to the ones the website uses", () => {
    expect(readCommendations(GC_PROFILE)).toEqual({ friendly: 369, teacher: 329, leader: 330 });
  });

  it("is null when the GC sent no commendations", () => {
    expect(readCommendations({})).toBeNull();
  });
});

describe("buildRankRecord", () => {
  const NOW = new Date("2026-12-21T00:00:00Z");

  it("builds the record the website reads", () => {
    const record = buildRankRecord("76561198877011661", GC_PROFILE, NOW);
    expect(record).toMatchObject({
      steamId64: "76561198877011661",
      premierRating: 21069,
      premierWins: 56,
      premier: { activeSeason: { rating: 21069, wins: 56 } },
      wingman: { rankId: 0, wins: 29 },
      commendations: { friendly: 369, teacher: 329, leader: 330 },
      playerLevel: 5,
      isCalibrated: true,
      updatedAt: NOW,
    });
  });

  it("still saves a player who has no Premier rating, without inventing numbers", () => {
    const record = buildRankRecord("76561198877011661", { rankings: [], player_level: 0 }, NOW);
    expect(record).toMatchObject({ premierRating: 0, isCalibrated: false });
    expect(record).not.toHaveProperty("commendations");
    expect(record).not.toHaveProperty("playerLevel");
  });
});
