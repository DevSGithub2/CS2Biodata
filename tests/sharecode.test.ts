import { encodeMatch } from "csgo-sharecode";
import { describe, expect, it } from "vitest";
import { decodeShareCode } from "@/lib/sharecode";

// The expected values come from the separate csgo-sharecode package (already a dependency),
// so our decoder is checked against an independent implementation, not against itself.
const MATCH = {
  matchId: 3230642215713767580n,
  reservationId: 3230647599455273103n,
  tvPort: 55788,
};
const SHARE_CODE = encodeMatch(MATCH);

describe("decodeShareCode", () => {
  it("decodes a share code into match id, outcome id and token", () => {
    expect(decodeShareCode(SHARE_CODE)).toEqual({
      matchId: MATCH.matchId.toString(),
      outcomeId: MATCH.reservationId.toString(),
      tokenId: MATCH.tvPort,
    });
  });

  // Real ids are large 64-bit numbers. (The reference encoder only handles ids with 16 hex digits,
  // so tiny ids like 1 can't be used as test input.)
  it("matches the reference package for other values, including the largest ones", () => {
    const cases = [
      { matchId: 3230642215713767581n, reservationId: 3230647599455273999n, tvPort: 0 },
      { matchId: 2n ** 64n - 1n, reservationId: 2n ** 64n - 1n, tvPort: 65535 },
      { matchId: 2n ** 63n, reservationId: 2n ** 60n + 7n, tvPort: 27015 },
    ];
    for (const match of cases) {
      expect(decodeShareCode(encodeMatch(match))).toEqual({
        matchId: match.matchId.toString(),
        outcomeId: match.reservationId.toString(),
        tokenId: match.tvPort,
      });
    }
  });

  it("accepts the code without the CSGO- prefix or dashes, and with spaces around it", () => {
    const bare = SHARE_CODE.replace(/^CSGO-/, "").replace(/-/g, "");
    expect(decodeShareCode(bare)).toEqual(decodeShareCode(SHARE_CODE));
    expect(decodeShareCode(`  ${SHARE_CODE}  `)).toEqual(decodeShareCode(SHARE_CODE));
  });

  it("returns null when the code is too short or too long", () => {
    expect(decodeShareCode(SHARE_CODE.slice(0, -1))).toBeNull();
    expect(decodeShareCode(`${SHARE_CODE}A`)).toBeNull();
    expect(decodeShareCode("")).toBeNull();
  });

  it("returns null for characters Valve's alphabet leaves out (0, 1, I, l, g)", () => {
    for (const badChar of ["0", "1", "I", "l", "g"]) {
      expect(decodeShareCode(`${SHARE_CODE.slice(0, -1)}${badChar}`)).toBeNull();
    }
  });
});
