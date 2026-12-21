import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, getSessionSteamId, SESSION_COOKIE, verifySessionToken } from "@/lib/session";

const STEAM_ID = "76561198877011661";
const OTHER_STEAM_ID = "76561198000000002";
const NOW = Date.UTC(2026, 0, 1);
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

// Swap one part of "<payload>.<signature>" to simulate a tampered cookie.
function withPayload(token: string, payload: object): string {
  const [, signature] = token.split(".");
  return `${Buffer.from(JSON.stringify(payload)).toString("base64url")}.${signature}`;
}

describe("signed session cookie", () => {
  beforeEach(() => {
    // A test-only secret; the real one only exists in Heroku Config Vars.
    vi.stubEnv("SESSION_SECRET", "test-only-session-secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("gives back the SteamID from a token it created", () => {
    const token = createSessionToken(STEAM_ID, NOW);
    expect(verifySessionToken(token, NOW)).toBe(STEAM_ID);
  });

  it("expires after 30 days", () => {
    const token = createSessionToken(STEAM_ID, NOW);
    expect(verifySessionToken(token, NOW + THIRTY_DAYS_MS - 1)).toBe(STEAM_ID);
    expect(verifySessionToken(token, NOW + THIRTY_DAYS_MS)).toBeNull();
  });

  it("rejects a token whose SteamID was changed (the signature no longer matches)", () => {
    const token = createSessionToken(STEAM_ID, NOW);
    const forged = withPayload(token, { sid: OTHER_STEAM_ID, exp: NOW + THIRTY_DAYS_MS });
    expect(verifySessionToken(forged, NOW)).toBeNull();
  });

  it("rejects a token signed with a different secret", () => {
    const token = createSessionToken(STEAM_ID, NOW);
    vi.stubEnv("SESSION_SECRET", "a-different-secret");
    expect(verifySessionToken(token, NOW)).toBeNull();
  });

  it.each([undefined, "", STEAM_ID, "abc", "a.b.c", "only-payload."])("rejects %j", (token) => {
    expect(verifySessionToken(token, NOW)).toBeNull();
  });

  it("reads the cookie by name from a cookie store", () => {
    const token = createSessionToken(STEAM_ID);
    const store = { get: (name: string) => (name === SESSION_COOKIE ? { value: token } : undefined) };
    expect(getSessionSteamId(store)).toBe(STEAM_ID);
    expect(getSessionSteamId({ get: () => undefined })).toBeNull();
  });

  it("throws a clear error when SESSION_SECRET is missing", () => {
    vi.stubEnv("SESSION_SECRET", "");
    expect(() => createSessionToken(STEAM_ID, NOW)).toThrow(/SESSION_SECRET/);
  });
});
