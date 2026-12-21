import { describe, expect, it } from "vitest";
import {
  CompareQuerySchema,
  PlayerLookupQuerySchema,
  SteamIdSchema,
  ValveLinkSchema,
} from "@/lib/schemas";

describe("SteamIdSchema", () => {
  it("accepts a 17-digit SteamID64 and trims spaces", () => {
    expect(SteamIdSchema.parse(" 76561198877011661 ")).toBe("76561198877011661");
  });

  it.each(["7656119887701166", "765611988770116610", "7656119887701166a", "", "gaben"])(
    "rejects %j",
    (input) => {
      expect(SteamIdSchema.safeParse(input).success).toBe(false);
    }
  );
});

describe("PlayerLookupQuerySchema", () => {
  it("accepts a vanity name or profile URL and trims it", () => {
    expect(PlayerLookupQuerySchema.parse("  some_player ")).toBe("some_player");
    expect(PlayerLookupQuerySchema.parse("https://steamcommunity.com/id/some_player")).toBe(
      "https://steamcommunity.com/id/some_player"
    );
  });

  it("rejects empty or whitespace-only searches", () => {
    expect(PlayerLookupQuerySchema.safeParse("").success).toBe(false);
    expect(PlayerLookupQuerySchema.safeParse("    ").success).toBe(false);
  });

  it("caps the length at 200 characters", () => {
    expect(PlayerLookupQuerySchema.safeParse("a".repeat(200)).success).toBe(true);
    expect(PlayerLookupQuerySchema.safeParse("a".repeat(201)).success).toBe(false);
  });
});

describe("CompareQuerySchema", () => {
  it("needs both players", () => {
    expect(CompareQuerySchema.safeParse({ a: "player_one", b: "player_two" }).success).toBe(true);
    expect(CompareQuerySchema.safeParse({ a: "player_one" }).success).toBe(false);
    expect(CompareQuerySchema.safeParse({ a: "player_one", b: " " }).success).toBe(false);
  });
});

describe("ValveLinkSchema", () => {
  const shareCode = "CSGO-GADqf-jjyJ8-cSP2r-smZRo-TO2xK";

  it("upper-cases the auth code and accepts an optional share code", () => {
    const parsed = ValveLinkSchema.parse({ authCode: "abcd-efghi-jklm", shareCode });
    expect(parsed.authCode).toBe("ABCD-EFGHI-JKLM");
    expect(ValveLinkSchema.safeParse({ authCode: "ABCD-EFGHI-JKLM", shareCode: "" }).success).toBe(true);
    expect(ValveLinkSchema.safeParse({ authCode: "ABCD-EFGHI-JKLM" }).success).toBe(true);
  });

  it("rejects badly formatted codes", () => {
    expect(ValveLinkSchema.safeParse({ authCode: "ABCD-EFGH-JKLM" }).success).toBe(false);
    expect(ValveLinkSchema.safeParse({ authCode: "ABCD-EFGHI-JKLM", shareCode: "CSGO-123" }).success).toBe(false);
  });
});
