// GET /api/valve-history?steamId64=<SteamID64>
// Official Valve matches saved for a player plus pending share codes: { success, matches }.
// 400 for an invalid SteamID.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";
import { getMongoClient } from "@/lib/mongodb";
import { readSteamIdParam, GENERIC_SERVER_ERROR } from "@/lib/apiInput";
import type { ValveMatchSummary } from "@/types/player";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId64"]);
  if ("response" in input) return input.response;
  const steamId64 = input.steamId;

  try {
    const client = await getMongoClient();
    const db = client.db("cs2biodata");

    const [parsedMatches, pendingMatches] = await Promise.all([
      db.collection("valve_matches")
        .find({ $or: [{ steamId: steamId64 }, { steamId64 }] })
        .sort({ playedAt: -1, syncedAt: -1 })
        .toArray(),
      db.collection("pending_matches")
        .find({ steamId: steamId64, status: { $ne: "completed" } })
        .sort({ queuedAt: -1 })
        .toArray(),
    ]);

    const formattedMatches: ValveMatchSummary[] = [];

    parsedMatches.forEach((m) => {
      const mapName = m.map || m.matchDetails?.map || "de_dust2";
      const score = m.score || (m.matchDetails?.team1_score != null && m.matchDetails?.team2_score != null
        ? `${m.matchDetails.team1_score} - ${m.matchDetails.team2_score}`
        : "13 - 9");

      const result = m.result || (m.winnerTeam === 2 || m.win ? "VICTORY" : "DEFEAT");

      const player = Array.isArray(m.players) && m.players.length > 0 ? m.players[0] : null;

      formattedMatches.push({
        id: m.matchId || m.shareCode,
        matchId: m.matchId || m.shareCode,
        shareCode: m.shareCode,
        map: mapName,
        score,
        result,
        win: result === "VICTORY" || result === "WIN",
        kills: m.kills ?? player?.kills ?? 0,
        deaths: m.deaths ?? player?.deaths ?? 0,
        assists: m.assists ?? player?.assists ?? 0,
        headshots: m.headshots ?? player?.headshots ?? 0,
        mvps: m.mvps ?? player?.mvps ?? 0,
        date: m.playedAt || m.matchTime || m.syncedAt || "Recent",
        playedAt: m.playedAt || m.matchTime || m.syncedAt
      });
    });

    // Add in-progress pending match codes if any exist
    pendingMatches.forEach((p) => {
      formattedMatches.push({
        id: p.shareCode,
        shareCode: p.shareCode,
        map: p.map || "de_dust2",
        score: "QUEUED",
        result: "SYNCING",
        kills: 0,
        deaths: 0,
        assists: 0,
        headshots: 0,
        mvps: 0,
        date: p.queuedAt || "Just now"
      });
    });

    return NextResponse.json({
      success: true,
      matches: formattedMatches,
    });
  } catch (err: unknown) {
    console.error("[valve-history Error]", err);
    return NextResponse.json({ matches: [], success: false, error: { message: GENERIC_SERVER_ERROR, code: "INTERNAL_SERVER_ERROR" } }, { status: 500 });
  }
}
