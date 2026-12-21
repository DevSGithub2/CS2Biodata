import { describe, expect, it } from "vitest";
import { filterInventory, rarityOptions, shortWear, splitItemName } from "@/components/player/inventoryStyles";
import type { InventoryItem } from "@/types/player";

const item = (overrides: Partial<InventoryItem>): InventoryItem => ({ id: "1", name: "Item", type: "other", ...overrides });

describe("splitItemName", () => {
  it("separates weapon, skin and wear", () => {
    expect(splitItemName(item({ name: "StatTrak™ AK-47 | Slate (Field-Tested)", wear: "Field-Tested" }))).toEqual({
      title: "Slate",
      subtitle: "StatTrak™ AK-47",
    });
  });

  it("keeps names without a skin as the title", () => {
    expect(splitItemName(item({ name: "Premier Season Four Medal" }))).toEqual({
      title: "Premier Season Four Medal",
      subtitle: null,
    });
  });
});

describe("shortWear", () => {
  it("abbreviates Steam exteriors and ignores missing wear", () => {
    expect(shortWear("Minimal Wear")).toBe("MW");
    expect(shortWear(null)).toBeNull();
  });
});

describe("filterInventory and rarityOptions", () => {
  const items = [
    item({ id: "a", name: "AWP | Duality", type: "sniper", rarity: "Classified" }),
    item({ id: "b", name: "Charm | Lil' Smokey", type: "other", rarity: "High Grade" }),
    item({ id: "c", name: "2026 Service Medal", type: "medal", rarity: "Extraordinary" }),
  ];

  it("filters by Steam's rarity name and puts unknown types under Charms & Other", () => {
    const base = { search: "", statTrakOnly: false };
    expect(filterInventory(items, { ...base, category: "all", rarity: "Extraordinary" }).map((i) => i.id)).toEqual(["c"]);
    expect(filterInventory(items, { ...base, category: "utility", rarity: "all" }).map((i) => i.id)).toEqual(["b"]);
  });

  it("lists each rarity once, in inventory order", () => {
    expect(rarityOptions(items)).toEqual(["Classified", "High Grade", "Extraordinary"]);
  });
});
