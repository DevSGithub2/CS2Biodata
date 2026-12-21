import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getMapThumbnail } from "@/lib/cs2-assets";

describe("getMapThumbnail", () => {
  it("finds the picture for the different ways a map name is written", () => {
    expect(getMapThumbnail("de_dust2")).toBe("/assets/maps/dust2.png");
    expect(getMapThumbnail("Dust 2")).toBe("/assets/maps/dust2.png");
    expect(getMapThumbnail("cs_office")).toBe("/assets/maps/office.png");
  });

  it("returns null for maps without a picture instead of another map's picture", () => {
    expect(getMapThumbnail("de_cbble")).toBeNull();
    expect(getMapThumbnail("Cobblestone")).toBeNull();
    expect(getMapThumbnail(undefined)).toBeNull();
  });

  it("only points to image files that really exist in public/", () => {
    const maps = ["ancient", "anubis", "cache", "dust2", "inferno", "italy", "mirage", "nuke", "office", "overpass", "train", "vertigo"];
    for (const map of maps) {
      const path = getMapThumbnail(map);
      expect(path).not.toBeNull();
      expect(existsSync(`public${path}`)).toBe(true);
    }
  });
});
