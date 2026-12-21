import { requireEnv } from "@/lib/env";
import type { PlayerSummary } from "@/types/cs2";
import type { SteamFriendListEntry, SteamPlayerBans } from "@/types/steam-api";

// Friends tab data: a player's Steam friends with each friend's ban status.
// (lib/services/steam.ts fetchFriendNetworkAudit is a lighter version for the player audit:
// it only samples 100 friends and returns counts.)

// Steam's GetPlayerSummaries and GetPlayerBans accept at most 100 SteamIDs per request.
const STEAM_IDS_PER_REQUEST = 100;
// Upper bound so a huge friend list can't fan out into hundreds of Steam requests.
const MAX_FRIENDS = 5000;

// What Steam says the friend is doing right now. Private profiles hide their status.
export type FriendStatus = "in-game" | "online" | "away" | "offline" | "private";

export interface FriendWithBans {
  steamid: string;
  // Unix seconds when the friendship started (0 when Steam doesn't say); used for sorting.
  friendSince: number;
  personaname: string;
  avatar: string;
  profileurl: string;
  // Any VAC, game or community ban.
  isBanned: boolean;
  vacBanned: boolean;
  communityBanned: boolean;
  vacBans: number;
  gameBans: number;
  // Days since the most recent VAC/game ban; null when there is none.
  daysSinceLastBan: number | null;
  status: FriendStatus;
  // Name of the game they are playing (only when status is "in-game").
  gameName: string | null;
}

export interface FriendsResult {
  friends: FriendWithBans[];
  // True when Steam refuses the friend list, which is what happens when it is private.
  isPrivate: boolean;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

// One Steam batch request; a failed batch counts as "no data" so one bad batch doesn't
// hide every other friend.
async function fetchSteamBatch<T>(url: string, readList: (json: unknown) => T[] | undefined): Promise<T[]> {
  const res = await fetch(url);
  if (!res.ok) return [];
  return readList(await res.json()) || [];
}

// Steam personastate: 0 offline, 1 online, 2 busy, 3 away, 4 snooze, 5/6 looking to trade/play.
// communityvisibilitystate 3 means public; other values hide the status.
export function friendStatus(player: PlayerSummary): FriendStatus {
  if (player.gameextrainfo || player.gameid) return "in-game";
  const state = player.personastate ?? 0;
  if (state === 3 || state === 4) return "away";
  if (state > 0) return "online";
  return player.communityvisibilitystate === 3 ? "offline" : "private";
}

/** Combines a friend's Steam profile, ban record and friendship date into one list row. */
export function toFriendWithBans(
  player: PlayerSummary,
  ban: SteamPlayerBans | undefined,
  friendSince: number | undefined
): FriendWithBans {
  const vacBans = ban?.NumberOfVACBans || (ban?.VACBanned ? 1 : 0);
  const gameBans = ban?.NumberOfGameBans || 0;
  const isCommunityBanned = Boolean(ban?.CommunityBanned);

  return {
    steamid: player.steamid,
    friendSince: friendSince ?? 0,
    personaname: player.personaname || "Steam user",
    avatar: player.avatarfull || player.avatarmedium || player.avatar || "",
    profileurl: player.profileurl || `https://steamcommunity.com/profiles/${player.steamid}`,
    isBanned: vacBans > 0 || gameBans > 0 || isCommunityBanned,
    vacBanned: vacBans > 0,
    communityBanned: isCommunityBanned,
    vacBans,
    gameBans,
    daysSinceLastBan: vacBans > 0 || gameBans > 0 ? (ban?.DaysSinceLastBan ?? null) : null,
    status: friendStatus(player),
    gameName: player.gameextrainfo || null,
  };
}

/** A player's friends with ban status, banned friends first. Throws only on unexpected errors. */
export async function fetchFriendsWithBans(steamId64: string): Promise<FriendsResult> {
  const apiKey = requireEnv("STEAM_API_KEY");

  const friendListRes = await fetch(
    `https://api.steampowered.com/ISteamUser/GetFriendList/v0001/?key=${apiKey}&steamid=${steamId64}&relationship=friend`,
    { next: { revalidate: 300 } }
  );
  // Steam refuses the list when it is private: not an error, just nothing to show.
  if (!friendListRes.ok) return { friends: [], isPrivate: true };

  const friendListData = await friendListRes.json();
  const friendList: SteamFriendListEntry[] = (friendListData?.friendslist?.friends || []).slice(0, MAX_FRIENDS);
  if (friendList.length === 0) return { friends: [], isPrivate: false };

  const friendSince = new Map(friendList.map((f) => [f.steamid, f.friend_since ?? 0]));
  const idBatches = chunkArray(
    friendList.map((f) => f.steamid),
    STEAM_IDS_PER_REQUEST
  );

  const [summaryBatches, banBatches] = await Promise.all([
    Promise.all(
      idBatches.map((batch) =>
        fetchSteamBatch<PlayerSummary>(
          `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${apiKey}&steamids=${batch.join(",")}`,
          (json) => (json as { response?: { players?: PlayerSummary[] } })?.response?.players
        )
      )
    ),
    Promise.all(
      idBatches.map((batch) =>
        fetchSteamBatch<SteamPlayerBans>(
          `https://api.steampowered.com/ISteamUser/GetPlayerBans/v1/?key=${apiKey}&steamids=${batch.join(",")}`,
          (json) => (json as { players?: SteamPlayerBans[] })?.players
        )
      )
    ),
  ]);

  const bansById = new Map(banBatches.flat().map((ban) => [ban.SteamId, ban]));
  const friends = summaryBatches
    .flat()
    .map((player) => toFriendWithBans(player, bansById.get(player.steamid), friendSince.get(player.steamid)));

  friends.sort(compareFriends);
  return { friends, isPrivate: false };
}

/**
 * Banned friends first, then newest friendships first. Steam returns profiles in a random order
 * on every request, so without the date and SteamID tie-breakers the list reshuffled on refresh.
 */
export function compareFriends(a: FriendWithBans, b: FriendWithBans): number {
  if (a.isBanned !== b.isBanned) return a.isBanned ? -1 : 1;
  if (a.friendSince !== b.friendSince) return b.friendSince - a.friendSince;
  return a.steamid.localeCompare(b.steamid);
}
