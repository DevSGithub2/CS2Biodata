import { optionalEnv } from "@/lib/env";

// Site-wide constants used by SEO metadata, robots.txt and the sitemap,
// so the public URL and name are defined in exactly one place.
export const PRODUCTION_SITE_URL = "https://www.cs2biotdata.me";

// APP_URL lets a test copy (e.g. a Heroku staging app) run on its own address. The live site
// doesn't set it, so it keeps using PRODUCTION_SITE_URL. Read at build time for static pages
// (robots.txt, sitemap), so changing it needs a rebuild. new URL() fails the build on a bad value.
export const SITE_URL = new URL(optionalEnv("APP_URL") ?? PRODUCTION_SITE_URL).origin;

// False on a test copy: it must not be indexed by search engines or use the live cookie domain.
export const IS_PRODUCTION_SITE = SITE_URL === PRODUCTION_SITE_URL;
export const SITE_NAME = "CS2BioData";
export const SITE_DESCRIPTION =
  "Look up any Counter-Strike 2 player: Steam profile, Premier rating, FACEIT level and Elo, VAC bans, inventory and friends.";
// Public source code; also the contact point on the About/Privacy/Terms pages.
export const SOURCE_REPO_URL = "https://github.com/DevSGithub2/CS2Biodata";
export const CONTACT_URL = `${SOURCE_REPO_URL}/issues`;

// Base URL for links that must come back to this app (e.g. the Steam login callback):
// the local dev server when the browser asked for localhost, otherwise this app's public address.
// It takes the Host header the browser sent, not req.nextUrl: behind Heroku's router Next.js sees
// the dyno's own address (localhost:<port>), which would wrongly look like local development.
export function getAppBaseUrl(hostHeader: string | null): string {
  const hostname = (hostHeader ?? "").split(":")[0];
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  return isLocal ? `http://${hostHeader}` : SITE_URL;
}
