import { describe, expect, it } from "vitest";
import { countryFlag } from "@/lib/countryFlag";

describe("countryFlag", () => {
  it("turns a two-letter country code into its flag", () => {
    expect(countryFlag("ua")).toBe("🇺🇦");
    expect(countryFlag("IN")).toBe("🇮🇳");
  });

  it("returns null for missing or invalid codes", () => {
    expect(countryFlag(undefined)).toBeNull();
    expect(countryFlag("")).toBeNull();
    expect(countryFlag("usa")).toBeNull();
  });
});
