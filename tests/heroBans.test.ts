import { describe, expect, it } from "vitest";
import { banSummary } from "@/components/player/HeroRankBadges";

const CLEAN = { vacBans: 0, gameBans: 0, communityBanned: false, economyBan: "none", daysSinceLastBan: 0 };

describe("banSummary", () => {
  it("is empty for a clean account", () => {
    expect(banSummary(CLEAN)).toEqual([]);
  });

  it("lists every ban type on record", () => {
    expect(banSummary({ ...CLEAN, vacBans: 1, gameBans: 2, communityBanned: true, economyBan: "probation" })).toEqual([
      "1 VAC",
      "2 GAME",
      "COMMUNITY",
      "TRADE",
    ]);
  });
});
