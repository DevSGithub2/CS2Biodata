import { describe, expect, it } from "vitest";
import { parseAndConvertSteamID } from "@/lib/steamid";

// One real account written in every format Steam uses.
const STEAM_ID64 = "76561198877011661";
const STEAM_ID2 = "STEAM_0:1:458372966";
const STEAM_ID3 = "[U:1:916745933]";
const ACCOUNT_ID = 916745933;

describe("parseAndConvertSteamID", () => {
  it("converts a SteamID64 into every other format", () => {
    expect(parseAndConvertSteamID(STEAM_ID64)).toEqual({
      isValid: true,
      steamID: STEAM_ID2,
      steamID3: STEAM_ID3,
      steamID64: STEAM_ID64,
      accountID: ACCOUNT_ID,
      profileUrl: `https://steamcommunity.com/profiles/${STEAM_ID64}`,
    });
  });

  it.each([STEAM_ID2, STEAM_ID3])("accepts the %s format", (input) => {
    const result = parseAndConvertSteamID(input);
    expect(result.isValid).toBe(true);
    expect(result.steamID64).toBe(STEAM_ID64);
  });

  it.each([
    `https://steamcommunity.com/profiles/${STEAM_ID64}`,
    `https://steamcommunity.com/profiles/${STEAM_ID64}/`,
    `http://www.steamcommunity.com/profiles/${STEAM_ID64}`,
    `  ${STEAM_ID64}  `,
  ])("strips the profile URL and spaces from %j", (input) => {
    expect(parseAndConvertSteamID(input).steamID64).toBe(STEAM_ID64);
  });

  it("marks a vanity name as not a SteamID instead of throwing", () => {
    const result = parseAndConvertSteamID("https://steamcommunity.com/id/some_vanity_name/");
    expect(result.isValid).toBe(false);
    expect(result.accountID).toBe(0);
  });

  it("marks account 0 (a number the format allows but no player has) as invalid", () => {
    expect(parseAndConvertSteamID("76561197960265728").isValid).toBe(false);
  });

  it.each(["", "not a steam id", "12345"])("rejects %j", (input) => {
    expect(parseAndConvertSteamID(input).isValid).toBe(false);
  });
});
