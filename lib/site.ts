// Site-wide constants used by SEO metadata, robots.txt and the sitemap,
// so the public URL and name are defined in exactly one place.
export const SITE_URL = "https://www.cs2biotdata.me";
export const SITE_NAME = "CS2BioData";
export const SITE_DESCRIPTION =
  "Look up any Counter-Strike 2 player: Steam profile, Premier rating, FACEIT level and Elo, VAC bans, inventory and friends.";
// Public source code; also the contact point on the About/Privacy/Terms pages.
export const SOURCE_REPO_URL = "https://github.com/DevSGithub2/CS2Biodata";
export const CONTACT_URL = `${SOURCE_REPO_URL}/issues`;

// Base URL for links that must come back to this app (e.g. the Steam login callback):
// the local dev server when running on localhost, otherwise the public site.
export function getAppBaseUrl(requestUrl: URL): string {
  const isLocal = requestUrl.hostname === "localhost" || requestUrl.hostname === "127.0.0.1";
  return isLocal ? requestUrl.origin : SITE_URL;
}
