import { beforeEach, describe, expect, it, vi } from "vitest";

// Every outside service is replaced, so these tests check only how getPlayerAudit combines them.
vi.mock("@/lib/mongodb", () => ({ getMongoClient: vi.fn() }));
vi.mock("@/lib/services/steam", () => ({
  resolveToSteamId64: vi.fn(async (query: string) => query),
  fetchSteamProfileAndBans: vi.fn(),
  fetchSteamLevel: vi.fn(async () => 25),
  fetchFriendNetworkAudit: vi.fn(async () => ({ totalFriends: 40, bannedFriendsCount: 1, friends: [], privateNetwork: false })),
  getPlayerExtraSteamTelemetry: vi.fn(async () => ({ playtimeHours: 1200, friendsCount: null })),
}));
vi.mock("@/lib/services/faceit", () => ({ fetchFaceitStats: vi.fn(async () => null) }));
vi.mock("@/lib/services/inventory", () => ({ fetchCS2Inventory: vi.fn(async () => ({ totalItems: 0, items: [] })) }));
vi.mock("@/lib/services/pricing", () => ({
  enrichInventoryWithPrices: vi.fn(async () => ({ items: [], totalValuationUSD: 0 })),
}));
vi.mock("@/lib/services/matches", () => ({ getPlayerMatchHistory: vi.fn(async () => []) }));

import { getMongoClient } from "@/lib/mongodb";
import { fetchSteamProfileAndBans } from "@/lib/services/steam";
import { accountAgeYears, getPlayerAudit } from "@/lib/services/playerAudit";

const STEAM_ID = "76561198000000001";
const PROFILE = { steamId64: STEAM_ID, personaName: "tester", timeCreated: 1262304000 };

// A fake "players" collection that remembers what was saved.
function fakeDb(cached: object | null) {
  const updateOne = vi.fn(async () => ({}));
  const collection = { findOne: vi.fn(async () => cached), updateOne };
  vi.mocked(getMongoClient).mockResolvedValue({ db: () => ({ collection: () => collection }) } as never);
  return { updateOne };
}

describe("getPlayerAudit", () => {
  beforeEach(() => {
    vi.stubEnv("STEAM_API_KEY", "test-only-key");
    vi.mocked(fetchSteamProfileAndBans).mockResolvedValue(PROFILE as never);
  });

  it("returns null for a query Steam can't turn into a SteamID64", async () => {
    expect(await getPlayerAudit("not-a-real-vanity-name")).toBeNull();
  });

  it("returns null when Steam has no such player", async () => {
    fakeDb(null);
    vi.mocked(fetchSteamProfileAndBans).mockResolvedValue(null);
    expect(await getPlayerAudit(STEAM_ID)).toBeNull();
  });

  it("serves a fresh cached copy without calling Steam", async () => {
    fakeDb({ steamId64: STEAM_ID, steamLevel: 10, updatedAt: new Date() });
    vi.mocked(fetchSteamProfileAndBans).mockClear();
    const audit = await getPlayerAudit(STEAM_ID);
    expect(audit).toMatchObject({ source: "mongodb_cache", steamLevel: 10 });
    expect(fetchSteamProfileAndBans).not.toHaveBeenCalled();
  });

  it("builds the profile live, falls back to the network friend count, and saves it", async () => {
    const { updateOne } = fakeDb(null);
    const audit = await getPlayerAudit(STEAM_ID);
    expect(audit).toMatchObject({
      source: "live_aggregated",
      steamLevel: 25,
      friendsCount: 40,
      playtimeTotalHours: 1200,
      steam: { personaName: "tester", steamLevel: 25, friendsCount: 40 },
    });
    expect(updateOne).toHaveBeenCalledTimes(1);
  });

  it("still works when MongoDB is down", async () => {
    vi.mocked(getMongoClient).mockRejectedValue(new Error("MongoDB unreachable"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await getPlayerAudit(STEAM_ID)).toMatchObject({ source: "live_aggregated" });
  });
});

describe("accountAgeYears", () => {
  it("counts whole years and handles a missing date", () => {
    const now = Date.UTC(2026, 0, 2);
    expect(accountAgeYears(Date.UTC(2010, 0, 1) / 1000, now)).toBe(16);
    expect(accountAgeYears(null, now)).toBeNull();
  });
});
