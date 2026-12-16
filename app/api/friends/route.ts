// GET /api/friends?steamId64=<SteamID64>
// The player's Steam friends (up to the Steam API limits) with VAC/game ban status for each,
// banned friends first: { success: true, data: { friends, isPrivate } }. 400 for an invalid SteamID.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { optionalEnv } from "@/lib/env";
import { readSteamIdParam, GENERIC_SERVER_ERROR } from "@/lib/apiInput";
import type { PlayerSummary } from "@/types/cs2";
import type { SteamFriendListEntry, SteamPlayerBans } from "@/types/steam-api";

function chunkArray<T>(arr: T[], size = 100): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId64"]);
  if ("response" in input) return input.response;
  const steamId64 = input.steamId;

  // Read per request (not at import time) so a missing key is reported, never baked in.
  const STEAM_API_KEY = optionalEnv("STEAM_API_KEY");
  if (!STEAM_API_KEY) {
    console.error("[Friends] STEAM_API_KEY is not configured");
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }

  try {
    const friendListRes = await fetch(
      `https://api.steampowered.com/ISteamUser/GetFriendList/v0001/?key=${STEAM_API_KEY}&steamid=${steamId64}&relationship=friend`,
      { next: { revalidate: 300 } }
    );

    if (!friendListRes.ok) {
      // Steam refuses the list when it is private: not an error, just nothing to show.
      return successResponse({ friends: [], isPrivate: true });
    }

    const friendListData = await friendListRes.json();
    const friendsRaw: SteamFriendListEntry[] = friendListData?.friendslist?.friends || [];

    if (friendsRaw.length === 0) {
      return successResponse({ friends: [], isPrivate: false });
    }

    const boundedFriends = friendsRaw.slice(0, 5000);
    const friendSinceMap = new Map<string, number>();
    boundedFriends.forEach((f) => {
      friendSinceMap.set(f.steamid, f.friend_since ?? 0);
    });

    const allIds = boundedFriends.map((f) => f.steamid);
    const idBatches = chunkArray(allIds, 100);

    const [summariesResults, bansResults] = await Promise.all([
      Promise.all(
        idBatches.map(async (batch) => {
          const idsCsv = batch.join(",");
          const res = await fetch(
            `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${STEAM_API_KEY}&steamids=${idsCsv}`
          );
          if (!res.ok) return [];
          const data = await res.json();
          return (data?.response?.players || []) as PlayerSummary[];
        })
      ),
      Promise.all(
        idBatches.map(async (batch) => {
          const idsCsv = batch.join(",");
          const res = await fetch(
            `https://api.steampowered.com/ISteamUser/GetPlayerBans/v1/?key=${STEAM_API_KEY}&steamids=${idsCsv}`
          );
          if (!res.ok) return [];
          const data = await res.json();
          return (data?.players || []) as SteamPlayerBans[];
        })
      ),
    ]);

    const allPlayers = summariesResults.flat();
    const allBans = bansResults.flat();

    const bansMap = new Map<string, SteamPlayerBans>();
    allBans.forEach((b) => {
      bansMap.set(b.SteamId, b);
    });

    const enrichedFriends = allPlayers.map((p) => {
      const banInfo = bansMap.get(p.steamid);
      const isVacBanned = Boolean(banInfo?.VACBanned || (banInfo?.NumberOfVACBans || 0) > 0);
      const isCommunityBanned = Boolean(banInfo?.CommunityBanned);
      const isGameBanned = (banInfo?.NumberOfGameBans || 0) > 0;
      const isBanned = isVacBanned || isCommunityBanned || isGameBanned;

      let banType = "CLEAN";
      if (isVacBanned) banType = `VAC BAN (${banInfo?.DaysSinceLastBan}d ago)`;
      else if (isGameBanned) banType = `GAME BAN (${banInfo?.DaysSinceLastBan}d ago)`;
      else if (isCommunityBanned) banType = "COMMUNITY BAN";

      const friendSince = friendSinceMap.get(p.steamid);
      const relationship = friendSince
        ? `Friends since ${new Date(friendSince * 1000).getFullYear()}`
        : "Friend";

      return {
        steamid: p.steamid,
        personaname: p.personaname || "Unknown Operative",
        avatar: p.avatarfull || p.avatarmedium || p.avatar || "",
        profileurl: p.profileurl || `https://steamcommunity.com/profiles/${p.steamid}`,
        isBanned,
        banType,
        vacBanned: isVacBanned,
        communityBanned: isCommunityBanned,
        relationship,
      };
    });

    enrichedFriends.sort((a, b) => (b.isBanned ? 1 : 0) - (a.isBanned ? 1 : 0));

    return successResponse({ friends: enrichedFriends, isPrivate: false });
  } catch (err: unknown) {
    console.error("[Friends Error]", err);
    return errorResponse(GENERIC_SERVER_ERROR, 500, "INTERNAL_SERVER_ERROR");
  }
}
