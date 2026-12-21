import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareFriends, fetchFriendsWithBans, friendStatus, toFriendWithBans } from "@/lib/services/friends";
import type { SteamPlayerBans } from "@/types/steam-api";

const CLEAN_BAN: SteamPlayerBans = {
  SteamId: "1",
  CommunityBanned: false,
  VACBanned: false,
  NumberOfVACBans: 0,
  DaysSinceLastBan: 0,
  NumberOfGameBans: 0,
  EconomyBan: "none",
};

// A fake Steam API: `friendCount` friends, where every 50th friend has a VAC ban.
function mockSteam(friendCount: number, friendListStatus = 200) {
  const fetchMock = vi.fn(async (url: string) => {
    const ids = new URL(url).searchParams.get("steamids")?.split(",") ?? [];
    let body: unknown;
    if (url.includes("GetFriendList")) {
      body = {
        friendslist: {
          friends: Array.from({ length: friendCount }, (_, i) => ({ steamid: String(i), friend_since: 1577836800 })),
        },
      };
    } else if (url.includes("GetPlayerSummaries")) {
      body = { response: { players: ids.map((id) => ({ steamid: id, personaname: `friend ${id}` })) } };
    } else {
      body = { players: ids.map((id) => ({ ...CLEAN_BAN, SteamId: id, VACBanned: Number(id) % 50 === 49 })) };
    }
    const status = url.includes("GetFriendList") ? friendListStatus : 200;
    return new Response(JSON.stringify(body), { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("fetchFriendsWithBans", () => {
  beforeEach(() => {
    vi.stubEnv("STEAM_API_KEY", "test-only-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reports a private friend list when Steam refuses it", async () => {
    mockSteam(0, 401);
    expect(await fetchFriendsWithBans("76561198000000001")).toEqual({ friends: [], isPrivate: true });
  });

  it("returns an empty public list when the player has no friends", async () => {
    mockSteam(0);
    expect(await fetchFriendsWithBans("76561198000000001")).toEqual({ friends: [], isPrivate: false });
  });

  it("asks Steam in batches of 100 and puts banned friends first", async () => {
    const fetchMock = mockSteam(150);
    const { friends } = await fetchFriendsWithBans("76561198000000001");

    // 1 friend list request + 2 summary batches + 2 ban batches (100 + 50 friends).
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(friends).toHaveLength(150);
    // Same friendship date for everyone here, so ties are broken by SteamID.
    expect(friends.slice(0, 3).map((f) => f.steamid)).toEqual(["149", "49", "99"]);
    expect(friends[3].isBanned).toBe(false);
    expect(friends[3].friendSince).toBe(1577836800);
  });
});

describe("toFriendWithBans", () => {
  const player = { steamid: "1", personaname: "", profileurl: "", avatar: "", avatarmedium: "", avatarfull: "" };

  it("counts every kind of ban and fills in missing profile fields", () => {
    const vac = toFriendWithBans(player, { ...CLEAN_BAN, VACBanned: true, DaysSinceLastBan: 12 }, undefined);
    expect(vac).toMatchObject({ vacBans: 1, gameBans: 0, daysSinceLastBan: 12, isBanned: true });
    expect(vac.personaname).toBe("Steam user");
    expect(vac.profileurl).toBe("https://steamcommunity.com/profiles/1");
    expect(vac.friendSince).toBe(0);

    const both = toFriendWithBans(player, { ...CLEAN_BAN, NumberOfVACBans: 2, NumberOfGameBans: 1, DaysSinceLastBan: 3 }, undefined);
    expect(both).toMatchObject({ vacBans: 2, gameBans: 1, daysSinceLastBan: 3 });

    const community = toFriendWithBans(player, { ...CLEAN_BAN, CommunityBanned: true }, undefined);
    expect(community).toMatchObject({ isBanned: true, vacBanned: false, communityBanned: true, daysSinceLastBan: null });

    expect(toFriendWithBans(player, undefined, undefined)).toMatchObject({ isBanned: false, vacBans: 0, gameBans: 0 });
  });
});

describe("compareFriends", () => {
  const friend = (steamid: string, isBanned: boolean, friendSince: number) =>
    ({ ...toFriendWithBans({ steamid, personaname: "x", profileurl: "", avatar: "", avatarmedium: "", avatarfull: "" }, undefined, friendSince), isBanned });

  it("sorts banned first, then newest friendship, and gives the same order every time", () => {
    const list = [friend("3", false, 100), friend("1", false, 300), friend("2", true, 50), friend("4", false, 300)];
    expect([...list].sort(compareFriends).map((f) => f.steamid)).toEqual(["2", "1", "4", "3"]);
    expect([...list].reverse().sort(compareFriends).map((f) => f.steamid)).toEqual(["2", "1", "4", "3"]);
  });
});

describe("friendStatus", () => {
  const base = { steamid: "1", personaname: "x", profileurl: "", avatar: "", avatarmedium: "", avatarfull: "" };

  it("reads Steam's persona state, game and profile visibility", () => {
    expect(friendStatus({ ...base, personastate: 1, gameextrainfo: "Counter-Strike 2" })).toBe("in-game");
    expect(friendStatus({ ...base, personastate: 1 })).toBe("online");
    expect(friendStatus({ ...base, personastate: 3 })).toBe("away");
    expect(friendStatus({ ...base, personastate: 0, communityvisibilitystate: 3 })).toBe("offline");
    expect(friendStatus({ ...base, personastate: 0, communityvisibilitystate: 1 })).toBe("private");
  });
});
