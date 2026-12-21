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
// the local dev server when running on localhost, otherwise this app's public address.
export function getAppBaseUrl(requestUrl: URL): string {
  const isLocal = requestUrl.hostname === "localhost" || requestUrl.hostname === "127.0.0.1";
  return isLocal ? requestUrl.origin : SITE_URL;
}
