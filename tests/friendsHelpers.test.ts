import { describe, expect, it } from "vitest";
import {
  banAgeLabel,
  banBadges,
  countByFilter,
  friendSinceLabel,
  matchesSearch,
  sortFriends,
} from "@/components/player/friendsHelpers";
import type { SteamFriend } from "@/types/player";

const friend = (overrides: Partial<SteamFriend>): SteamFriend => ({
  steamid: "1",
  friendSince: 0,
  personaname: "Player",
  avatar: "",
  profileurl: "",
  isBanned: false,
  vacBanned: false,
  communityBanned: false,
  vacBans: 0,
  gameBans: 0,
  daysSinceLastBan: null,
  status: "offline",
  gameName: null,
  ...overrides,
});

describe("banAgeLabel", () => {
  it("turns Steam's day count into a readable age", () => {
    expect(banAgeLabel(null)).toBeNull();
    expect(banAgeLabel(0)).toBe("today");
    expect(banAgeLabel(27)).toBe("27d ago");
    expect(banAgeLabel(120)).toBe("4 mo ago");
    expect(banAgeLabel(7432)).toBe("20 yr ago");
  });
});

describe("banBadges", () => {
  it("lists every ban type with counts", () => {
    expect(banBadges(friend({ vacBans: 2, gameBans: 1, communityBanned: true })).map((b) => b.label)).toEqual([
      "VAC ×2",
      "GAME BAN",
      "COMMUNITY",
    ]);
    expect(banBadges(friend({}))).toEqual([]);
  });
});

describe("friendSinceLabel", () => {
  it("shows month and year, or nothing when Steam has no date", () => {
    expect(friendSinceLabel(1706260287)).toBe("Jan 2024");
    expect(friendSinceLabel(0)).toBeNull();
  });
});

describe("filters, search and sorting", () => {
  const list = [
    friend({ steamid: "1", personaname: "bravo", friendSince: 100, status: "in-game" }),
    friend({ steamid: "2", personaname: "Alpha", friendSince: 300, isBanned: true, vacBans: 1 }),
    friend({ steamid: "3", personaname: "charlie", friendSince: 200, status: "away" }),
  ];

  it("counts online friends including in-game and away", () => {
    expect(countByFilter(list)).toEqual({ all: 3, banned: 1, clean: 2, online: 2 });
  });

  it("searches by name or SteamID", () => {
    expect(list.filter((f) => matchesSearch(f, "ALP")).map((f) => f.steamid)).toEqual(["2"]);
    expect(list.filter((f) => matchesSearch(f, "3")).map((f) => f.steamid)).toEqual(["3"]);
  });

  it("sorts by bans, date and name", () => {
    expect(sortFriends(list, "banned").map((f) => f.steamid)).toEqual(["2", "3", "1"]);
    expect(sortFriends(list, "oldest").map((f) => f.steamid)).toEqual(["1", "3", "2"]);
    expect(sortFriends(list, "name").map((f) => f.personaname)).toEqual(["Alpha", "bravo", "charlie"]);
  });
});
