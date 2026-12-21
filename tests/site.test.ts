import { afterEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";

// lib/site.ts reads APP_URL once when it is imported, so each test stubs the env first
// and then imports fresh copies of the modules.
async function loadWithAppUrl(appUrl: string | undefined) {
  vi.resetModules();
  vi.stubEnv("SESSION_SECRET", "test-only-session-secret");
  vi.stubEnv("APP_URL", appUrl ?? "");
  const site = await import("@/lib/site");
  const session = await import("@/lib/session");
  return { site, session };
}

function sessionCookieDomain(
  session: typeof import("@/lib/session"),
  isLocal: boolean
): string | undefined {
  const response = NextResponse.redirect("https://example.com/");
  session.setSessionCookie(response, "76561198877011661", isLocal);
  return response.cookies.get(session.SESSION_COOKIE)?.domain;
}

describe("site address (APP_URL)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the live address and live cookie domain when APP_URL is not set", async () => {
    const { site, session } = await loadWithAppUrl(undefined);
    expect(site.SITE_URL).toBe("https://www.cs2biotdata.me");
    expect(site.IS_PRODUCTION_SITE).toBe(true);
    expect(sessionCookieDomain(session, false)).toBe(".cs2biotdata.me");
  });

  it("uses the test copy's own address and a host-only cookie when APP_URL is set", async () => {
    const { site, session } = await loadWithAppUrl("https://cs2biodata-staging.herokuapp.com/");
    expect(site.SITE_URL).toBe("https://cs2biodata-staging.herokuapp.com");
    expect(site.IS_PRODUCTION_SITE).toBe(false);
    expect(site.getAppBaseUrl("cs2biodata-staging.herokuapp.com")).toBe(
      "https://cs2biodata-staging.herokuapp.com"
    );
    expect(sessionCookieDomain(session, false)).toBeUndefined();
  });

  it("still uses the dev server address on localhost", async () => {
    const { site, session } = await loadWithAppUrl(undefined);
    expect(site.getAppBaseUrl("localhost:3000")).toBe(
      "http://localhost:3000"
    );
    expect(sessionCookieDomain(session, true)).toBeUndefined();
  });

  it("does not mistake Heroku's internal address for local development", async () => {
    // The browser's Host header is the public domain; localhost:<port> only appears in req.nextUrl.
    const { site } = await loadWithAppUrl(undefined);
    expect(site.getAppBaseUrl("www.cs2biotdata.me")).toBe("https://www.cs2biotdata.me");
    expect(site.getAppBaseUrl(null)).toBe("https://www.cs2biotdata.me");
  });
});
