import { afterEach, describe, expect, it, vi } from "vitest";
import { classifyInventoryItem, fetchInventoryItems, toInventoryItem } from "@/lib/services/inventory";
import type { SteamInventoryDescription } from "@/types/steam-api";

function description(overrides: Partial<SteamInventoryDescription>): SteamInventoryDescription {
  return { classid: "1", instanceid: "0", market_name: "AK-47 | Redline (Field-Tested)", ...overrides } as SteamInventoryDescription;
}

describe("classifyInventoryItem", () => {
  it("puts items in the Inventory tab categories", () => {
    expect(classifyInventoryItem("", "★ karambit | fade")).toBe("knife");
    expect(classifyInventoryItem("type_hands", "★ sport gloves | vice")).toBe("gloves");
    expect(classifyInventoryItem("", "awp | asiimov")).toBe("sniper");
    expect(classifyInventoryItem("", "ak-47 | redline")).toBe("rifle");
    expect(classifyInventoryItem("", "glock-18 | fade")).toBe("pistol");
    expect(classifyInventoryItem("", "mac-10 | neon rider")).toBe("smg");
    expect(classifyInventoryItem("", "nova | hyper beast")).toBe("heavy");
    expect(classifyInventoryItem("customplayer", "sir bloody darryl")).toBe("agent");
    expect(classifyInventoryItem("", "dreams & nightmares case")).toBe("case");
    expect(classifyInventoryItem("", "music kit | the verkkars")).toBe("musickit");
    expect(classifyInventoryItem("", "something new")).toBe("other");
  });
});

describe("toInventoryItem", () => {
  it("reads rarity, wear, name tag, stickers and icon from the Steam description", () => {
    const item = toInventoryItem(
      description({
        icon_url: "abc",
        tradable: 1,
        marketable: 0,
        tags: [
          { category: "Rarity", color: "EB4B4B" },
          { category: "Exterior", name: "Field-Tested" },
          { category: "Weapon", name: "AK-47" },
        ],
        fraudwarnings: ["Name Tag: ''My Rifle''"],
        descriptions: [{ value: "<br>Sticker: Crown (Foil)</center>" }],
      } as Partial<SteamInventoryDescription>)
    );
    expect(item).toMatchObject({
      id: "1_0",
      type: "rifle",
      weapon: "AK-47",
      wear: "Field-Tested",
      rarityColor: "#eb4b4b",
      rarityScore: 500,
      nametag: "My Rifle",
      stickers: "Crown (Foil)",
      icon: "https://community.cloudflare.steamstatic.com/economy/image/abc",
      tradable: true,
      marketable: false,
    });
  });

  it("reads Steam's current tag format (localized_tag_name)", () => {
    const item = toInventoryItem(
      description({
        market_name: "StatTrak™ MP5-SD | Necro Jr. (Minimal Wear)",
        tags: [
          { category: "Type", internal_name: "CSGO_Type_SMG", localized_tag_name: "SMG" },
          { category: "Weapon", internal_name: "weapon_mp5sd", localized_tag_name: "MP5-SD" },
          { category: "Quality", internal_name: "strange", localized_tag_name: "StatTrak™" },
          { category: "Rarity", internal_name: "Rarity_Rare_Weapon", localized_tag_name: "Mil-Spec Grade", color: "4b69ff" },
          { category: "Exterior", internal_name: "WearCategory1", localized_tag_name: "Minimal Wear" },
        ],
      } as Partial<SteamInventoryDescription>)
    );
    expect(item).toMatchObject({
      type: "smg",
      weapon: "MP5-SD",
      wear: "Minimal Wear",
      rarity: "Mil-Spec Grade",
      quality: "StatTrak™",
      rarityColor: "#4b69ff",
    });
  });

  it("treats Steam collectibles as medals (or pins) with no wear and their real rarity name", () => {
    const tags = [
      { category: "Type", internal_name: "CSGO_Type_Collectible", localized_tag_name: "Collectible" },
      { category: "Quality", internal_name: "normal", localized_tag_name: "Normal" },
      { category: "Rarity", internal_name: "Rarity_Ancient", localized_tag_name: "Extraordinary", color: "eb4b4b" },
    ];
    const medal = toInventoryItem(description({ market_name: "Premier Season Four Medal", tags } as Partial<SteamInventoryDescription>));
    expect(medal).toMatchObject({ type: "medal", wear: null, quality: null, rarity: "Extraordinary", rarityScore: 150 });

    const pin = toInventoryItem(description({ market_name: "Black Mesa Pin", tags } as Partial<SteamInventoryDescription>));
    expect(pin.type).toBe("pin");
  });

  it("does not file a souvenir charm under cases", () => {
    const charm = toInventoryItem(
      description({
        market_name: "Souvenir Charm | Austin 2025 Highlight | The Teamflash",
        tags: [{ category: "Type", internal_name: "CSGO_Tool_Keychain", localized_tag_name: "Charm" }],
      } as Partial<SteamInventoryDescription>)
    );
    expect(charm.type).toBe("utility");
  });

  it("ranks knives above everything regardless of rarity colour", () => {
    expect(toInventoryItem(description({ market_name: "★ Karambit | Fade" })).rarityScore).toBe(1200);
  });
});

describe("fetchInventoryItems", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows Steam's pages, removes duplicates and sorts rarest first", async () => {
    const pages = [
      { descriptions: [description({ classid: "1" }), description({ classid: "2", market_name: "★ Karambit" })], more_items: 1, last_assetid: "99" },
      { descriptions: [description({ classid: "1" }), description({ classid: "3", market_name: "Sticker | Crown" })] },
    ];
    const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify(url ? pages.shift() : null)));
    vi.stubGlobal("fetch", fetchMock);

    const items = await fetchInventoryItems("76561198000000001");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain("start_assetid=99");
    expect(items.map((i) => i.id)).toEqual(["2_0", "1_0", "3_0"]);
  });

  it("returns an empty list for a private inventory", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));
    expect(await fetchInventoryItems("76561198000000001")).toEqual([]);
  });
});
