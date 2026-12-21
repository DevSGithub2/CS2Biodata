import { requireEnv } from "@/lib/env";
import type { PlayerSummary } from "@/types/cs2";
import type { SteamFriendListEntry, SteamOwnedGame, SteamPlayerBans } from "@/types/steam-api";
import { friendStatus } from "@/lib/services/friends";

// Read per call so a missing key fails with a clear error at request time.
function getSteamApiKey(): string {
  return requireEnv("STEAM_API_KEY");
}

export async function resolveToSteamId64(query: string): Promise<string> {
  let clean = decodeURIComponent(query).trim();

  // 1. Extract SteamID64 or vanity name from full URLs
  if (clean.includes("steamcommunity.com")) {
    const profilesMatch = clean.match(/\/profiles\/(\d{17})/);
    if (profilesMatch) return profilesMatch[1];

    const idMatch = clean.match(/\/id\/([^/?#]+)/);
    if (idMatch) clean = idMatch[1];
  }

  // 2. Direct 17-digit SteamID64
  const digitsOnlyMatch = clean.match(/\b(7656119\d{10})\b/);
  if (digitsOnlyMatch) {
    return digitsOnlyMatch[1];
  }

  // 3. Resolve Vanity Custom URL through Steam API
  // Read the key before the network call: a missing key is a setup problem, not a Steam outage.
  const apiKey = getSteamApiKey();
  let res: Response;
  try {
    res = await fetch(
      `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v0001/?key=${apiKey}&vanityurl=${encodeURIComponent(clean)}`,
      // Vanity names rarely change; 10 minutes keeps repeat searches off the Steam API
      // while a newly claimed name still starts working quickly.
      { next: { revalidate: 600 } }
    );
  } catch {
    throw new SteamApiError("Could not reach the Steam Web API");
  }
  assertKeyAccepted(res);
  if (!res.ok) {
    throw new SteamApiError(`Steam vanity lookup failed with status ${res.status}`);
  }

  const data = await res.json().catch(() => ({}));
  if (data.response?.success === 1 && data.response.steamid) {
    return data.response.steamid;
  }

  // No match: return the input unchanged so callers can report "player not found".
  return clean;
}

// Thrown when the Steam Web API itself fails (down, rate limited, bad key), so callers can
// tell "Steam is unavailable" apart from "this player does not exist".
export class SteamApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SteamApiError";
  }
}

// Steam answers 401/403 when STEAM_API_KEY is wrong or revoked. That is our configuration
// problem (plain Error -> generic 500 + server log), not "Steam is down" (SteamApiError -> 502).
function assertKeyAccepted(res: Response): void {
  if (res.status === 401 || res.status === 403) {
    throw new Error(`Steam rejected STEAM_API_KEY (status ${res.status}). Check the key in .env.local / Heroku Config Vars.`);
  }
}

const DEFAULT_STEAM_AVATAR = "https://avatars.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg";

// Returns null when Steam has no account with this SteamID64.
export async function fetchSteamProfileAndBans(steamId64: string) {
  const summaryUrl = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${getSteamApiKey()}&steamids=${steamId64}`;
  const bansUrl = `https://api.steampowered.com/ISteamUser/GetPlayerBans/v1/?key=${getSteamApiKey()}&steamids=${steamId64}`;

  let sumRes: Response;
  let banRes: Response;
  try {
    // Same 5-minute window as the MongoDB player cache in /api/player/audit.
    [sumRes, banRes] = await Promise.all([
      fetch(summaryUrl, { next: { revalidate: 300 } }),
      fetch(bansUrl, { next: { revalidate: 300 } })
    ]);
  } catch {
    throw new SteamApiError("Could not reach the Steam Web API");
  }

  assertKeyAccepted(sumRes);
  // Without this check a Steam outage (non-JSON error page) would look like "player not found".
  if (!sumRes.ok) {
    throw new SteamApiError(`Steam player summary request failed with status ${sumRes.status}`);
  }

  const sumJson = await sumRes.json().catch(() => ({}));
  const banJson = banRes.ok ? await banRes.json().catch(() => ({})) : {};

  const player = sumJson?.response?.players?.[0];
  if (!player) return null;

  const bans = banJson?.players?.[0] || null;
  const numVacBans = bans?.NumberOfVACBans || 0;
  const numGameBans = bans?.NumberOfGameBans || 0;
  const isVacBanned = Boolean(bans?.VACBanned) || numVacBans > 0;
  const isGameBanned = numGameBans > 0;

  return {
    steamId64,
    personaName: player.personaname || "Unknown Player",
    profileUrl: player.profileurl || `https://steamcommunity.com/profiles/${steamId64}`,
    avatar: player.avatarfull || player.avatar || DEFAULT_STEAM_AVATAR,
    country: player.loccountrycode || "GLOBAL",
    timeCreated: player.timecreated || null,
    // Steam uses 3 for "public"; anything else hides inventory, friends and playtime.
    isPublic: player.communityvisibilitystate === 3,
    // Online / in game / away / offline (private profiles hide it), same rules as the Friends tab.
    status: friendStatus(player),
    gameName: player.gameextrainfo || null,
    bans: {
      vacBanned: isVacBanned,
      numberOfVacBans: numVacBans,
      numberOfGameBans: numGameBans,
      gameBanned: isGameBanned,
      hasBan: isVacBanned || isGameBanned,
      daysSinceLastBan: bans?.DaysSinceLastBan || 0,
      communityBanned: Boolean(bans?.CommunityBanned),
      economyBan: bans?.EconomyBan || "none"
    }
  };
}

export async function fetchFriendNetworkAudit(steamId64: string) {
  try {
    const res = await fetch(
      `https://api.steampowered.com/ISteamUser/GetFriendList/v0001/?key=${getSteamApiKey()}&steamid=${steamId64}&relationship=friend`,
      // Friend lists change slowly, and this call fans out into 2 more requests below.
      { next: { revalidate: 600 } }
    );
    if (!res.ok) {
      return { totalFriends: 0, bannedFriendsCount: 0, friends: [], privateNetwork: true };
    }
    const json = await res.json();
    const rawFriends = json.friendslist?.friends || [];
    if (!rawFriends.length) {
      return { totalFriends: 0, bannedFriendsCount: 0, friends: [], privateNetwork: false };
    }

    const sampledIds = rawFriends.slice(0, 100).map((f: SteamFriendListEntry) => f.steamid).join(",");

    const [fSumRes, fBanRes] = await Promise.all([
      fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${getSteamApiKey()}&steamids=${sampledIds}`, { next: { revalidate: 600 } }),
      fetch(`https://api.steampowered.com/ISteamUser/GetPlayerBans/v1/?key=${getSteamApiKey()}&steamids=${sampledIds}`, { next: { revalidate: 600 } })
    ]);

    const fSum = await fSumRes.json().catch(() => ({}));
    const fBan = await fBanRes.json().catch(() => ({}));

    const banMap = new Map();
    (fBan.players || []).forEach((b: SteamPlayerBans) => {
      banMap.set(b.SteamId, Boolean(b.VACBanned || b.NumberOfVACBans > 0 || b.NumberOfGameBans > 0));
    });

    let bannedCount = 0;
    const friends = (fSum?.response?.players || []).map((p: PlayerSummary) => {
      const isBanned = banMap.get(p.steamid) || false;
      if (isBanned) bannedCount++;
      return {
        steamid: p.steamid,
        personaname: p.personaname,
        avatar: p.avatar,
        vacBanned: isBanned
      };
    });

    return {
      totalFriends: rawFriends.length,
      bannedFriendsCount: bannedCount,
      friends,
      privateNetwork: false
    };
  } catch {
    return { totalFriends: 0, bannedFriendsCount: 0, friends: [], privateNetwork: true };
  }
}


export async function getPlayerExtraSteamTelemetry(steamId64: string, apiKey: string) {
  try {
    const [gamesRes, friendsRes] = await Promise.all([
      fetch(
        `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${apiKey}&steamid=${steamId64}&include_played_free_games=1&format=json`,
        { next: { revalidate: 1800 } }
      ).catch(() => null),
      fetch(
        `https://api.steampowered.com/ISteamUser/GetFriendList/v1/?key=${apiKey}&steamid=${steamId64}&relationship=friend`,
        { next: { revalidate: 1800 } }
      ).catch(() => null)
    ]);

    let playtimeHours = null;
    let friendsCount = null;

    if (gamesRes && gamesRes.ok) {
      const gData = await gamesRes.json();
      const cs2 = (gData.response?.games || []).find((g: SteamOwnedGame) => g.appid === 730);
      if (cs2 && typeof cs2.playtime_forever === "number" && cs2.playtime_forever > 0) {
        playtimeHours = Math.round(cs2.playtime_forever / 60);
      }
    }

    // Community XML fallback if API playtime was marked private
    if (!playtimeHours) {
      try {
        const xmlRes = await fetch(`https://steamcommunity.com/profiles/${steamId64}/games?xml=1`, {
          headers: { "User-Agent": "Mozilla/5.0" },
          next: { revalidate: 3600 }
        });
        if (xmlRes.ok) {
          const xmlText = await xmlRes.text();
          const match = xmlText.match(/<appID>730<\/appID>[\s\S]*?<hoursOnRecord>([0-9.,]+)<\/hoursOnRecord>/);
          if (match && match[1]) {
            playtimeHours = Math.round(parseFloat(match[1].replace(/,/g, "")));
          }
        }
      } catch {
        // The XML page is optional; without it playtime just stays unknown.
      }
    }

    if (friendsRes && friendsRes.ok) {
      const fData = await friendsRes.json();
      if (Array.isArray(fData.friendslist?.friends)) {
        friendsCount = fData.friendslist.friends.length;
      }
    }

    return { playtimeHours, friendsCount };
  } catch (err) {
    console.error("[Steam Telemetry Fetch Error]:", err);
    return { playtimeHours: null, friendsCount: null };
  }
}

/** The player's Steam level, or 0 when it is unknown (no key, private profile, Steam error). */
export async function fetchSteamLevel(steamId64: string, apiKey: string | undefined): Promise<number> {
  if (!apiKey) return 0;
  try {
    const res = await fetch(
      `https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?key=${apiKey}&steamid=${steamId64}`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return 0;
    const json = await res.json();
    return typeof json.response?.player_level === "number" ? json.response.player_level : 0;
  } catch {
    // The level is a nice-to-have; the profile still loads without it.
    return 0;
  }
}
