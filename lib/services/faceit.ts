import { requireEnv } from "@/lib/env";
import type { FaceitGameStatsItem, FaceitPlayerProfile, FaceitPlayerStats } from "@/types/faceit-api";

type FaceitMatchStats = NonNullable<FaceitGameStatsItem["stats"]>;

// When the match ended, as an ISO string the browser formats in the visitor's own time zone.
// null (shown as "—") instead of a made-up date when FACEIT sends neither field.
function readMatchFinishedAt(stats: FaceitMatchStats): string | null {
  const raw = stats["Match Finished At"] ?? stats["Created At"];
  if (raw === undefined || raw === "") return null;
  // "Match Finished At" is milliseconds since 1970; "Created At" is an ISO date string.
  const date = new Date(typeof raw === "number" || /^\d+$/.test(raw) ? Number(raw) : raw);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function readNumber(value: string | number | undefined): number | null {
  if (value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// "0.39" -> 39 (whole percent), or null when FACEIT didn't send it.
function toPercent(value: string | number | undefined): number | null {
  const fraction = readNumber(value);
  return fraction === null ? null : Math.round(fraction * 100);
}

/**
 * The match score from the player's side, e.g. "13 / 8" for a 13–8 win.
 * FACEIT's "Score" lists the two teams in match order, not the player's team first, so a win
 * could show as "6 / 13". "Final Score" is the player's own team, which tells the order.
 */
export function readPlayerScore(stats: FaceitMatchStats): { own: number; enemy: number } | null {
  const parts = String(stats["Score"] ?? "").split("/").map((part) => Number(part.trim()));
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const own = readNumber(stats["Final Score"]);
  if (own !== null && parts.includes(own)) {
    const enemy = parts[0] === own ? parts[1] : parts[0];
    return { own, enemy };
  }
  // No "Final Score": the winner has more rounds.
  const won = String(stats["Result"]) === "1";
  const [high, low] = [Math.max(...parts), Math.min(...parts)];
  return won ? { own: high, enemy: low } : { own: low, enemy: high };
}

export interface FaceitMapStats {
  map: string;
  matches: number;
  wins: number | null;
  winRate: number | null;
  kdRatio: number | null;
  adr: number | null;
  image: string | null;
}

/** Lifetime stats per map (FACEIT "segments" of type Map, 5v5), most played first. */
export function readMapStats(segments: NonNullable<FaceitPlayerStats["segments"]>): FaceitMapStats[] {
  return segments
    .filter((seg) => seg.type === "Map" && seg.mode === "5v5" && seg.stats)
    .map((seg) => ({
      map: seg.label ?? "Unknown",
      matches: readNumber(seg.stats?.["Matches"]) ?? 0,
      wins: readNumber(seg.stats?.["Wins"]),
      winRate: readNumber(seg.stats?.["Win Rate %"]),
      kdRatio: readNumber(seg.stats?.["Average K/D Ratio"]),
      adr: readNumber(seg.stats?.["ADR"]),
      image: seg.img_regular ?? null,
    }))
    .filter((map) => map.matches > 0)
    .sort((a, b) => b.matches - a.matches || a.map.localeCompare(b.map));
}

export async function fetchFaceitStats(steamId64: string) {
  try {
    const faceitApiKey = requireEnv("FACEIT_API_KEY");

    // 1. Fetch Player Details & Elo
    const playerRes = await fetch(
      `https://open.faceit.com/data/v4/players?game=cs2&game_player_id=${steamId64}`,
      {
        headers: { Authorization: `Bearer ${faceitApiKey}` },
        next: { revalidate: 60 },
      }
    );

    if (!playerRes.ok) return null;
    const player: FaceitPlayerProfile = await playerRes.json();
    const playerId = player.player_id;
    const cs2Game = player.games?.cs2;

    if (!cs2Game) return null;

    // 2. Fetch Lifetime & Overall Stats
    let stats: FaceitPlayerStats | null = null;
    try {
      const statsRes = await fetch(
        `https://open.faceit.com/data/v4/players/${playerId}/stats/cs2`,
        {
          headers: { Authorization: `Bearer ${faceitApiKey}` },
          next: { revalidate: 60 },
        }
      );
      if (statsRes.ok) stats = await statsRes.json();
    } catch {}

    // 3. Fetch Real Match Stats (Official FACEIT v4 games/cs2/stats endpoint)
    let matchItems: FaceitGameStatsItem[] = [];
    try {
      const matchStatsRes = await fetch(
        `https://open.faceit.com/data/v4/players/${playerId}/games/cs2/stats?offset=0&limit=30`,
        {
          headers: { Authorization: `Bearer ${faceitApiKey}` },
          next: { revalidate: 60 },
        }
      );
      if (matchStatsRes.ok) {
        const matchData = await matchStatsRes.json();
        matchItems = matchData.items || [];
      }
    } catch (err) {
      console.error("[FACEIT Match Stats Error]", err);
    }

    // 4. Parse real match statistics. FACEIT's public API has no per-match Elo, so none is sent
    // (it used to be invented as current Elo +/-25 per win or loss).
    const formattedMatches = matchItems.map((m, idx) => {
      const s = m.stats || {};

      // Real map from API
      const rawMap = s["Map"] || s["i1"] || "Unknown";
      const cleanMap = String(rawMap)
        .toLowerCase()
        .replace(/^de_|^cs_/, "")
        .replace(/\s+/g, "")
        .replace(/ii$/, "2");

      const mapDisplayNames: Record<string, string> = {
        mirage: "Mirage",
        dust2: "Dust 2",
        inferno: "Inferno",
        vertigo: "Vertigo",
        nuke: "Nuke",
        anubis: "Anubis",
        cbble: "Cobblestone",
        ancient: "Ancient",
        cache: "Cache",
        overpass: "Overpass",
        train: "Train",
        office: "Office",
        italy: "Italy",
      };

      const mapName = mapDisplayNames[cleanMap] || (cleanMap.charAt(0).toUpperCase() + cleanMap.slice(1));

      // Real outcome: "1" = Win, "0" = Loss
      const isWin = String(s["Result"] || s["i10"]) === "1";
      // Missing values stay null (shown as "—"); they used to be filled with invented numbers.
      const playerScore = readPlayerScore(s);
      const score = playerScore ? `${playerScore.own} / ${playerScore.enemy}` : null;

      const kills = Number(s["Kills"] || s["i6"] || 0);
      const assists = Number(s["Assists"] || s["i7"] || 0);
      const deaths = Number(s["Deaths"] || s["i8"] || 0);

      const kd = Number((kills / Math.max(1, deaths)).toFixed(2));
      // Kills per round. (It used to be labelled "Rating", but FACEIT has no rating.)
      const krRatio = readNumber(s["K/R Ratio"] ?? s["c3"]);
      const adr = readNumber(s["ADR"]);

      return {
        // The real match id also makes the "open FACEIT room" link work.
        id: String(s["Match Id"] ?? idx + 1),
        finishedAt: readMatchFinishedAt(s),
        isWin,
        score,
        hsPercent: readNumber(s["Headshots %"]),
        krRatio,
        mvps: readNumber(s["MVPs"]),
        multiKills: {
          triple: readNumber(s["Triple Kills"]) ?? 0,
          quadro: readNumber(s["Quadro Kills"]) ?? 0,
          penta: readNumber(s["Penta Kills"]) ?? 0,
        },
        kda: `${kills} / ${deaths} / ${assists}`,
        kd,
        adr,
        map: mapName,
      };
    });

    const lifetime = stats?.lifetime || {};

    return {
      registered: true,
      nickname: player.nickname,
      avatar: player.avatar,
      country: player.country,
      activated_at: player.activated_at,
      region: cs2Game.region,
      // Everything below is real FACEIT data or null (shown as "—"), never a placeholder.
      elo: cs2Game.faceit_elo ?? null,
      skillLevel: cs2Game.skill_level ?? null,
      lifetime: {
        matches: readNumber(lifetime["Matches"]),
        winRate: lifetime["Win Rate %"] || null,
        kdRatio: readNumber(lifetime["Average K/D Ratio"]),
        headshots: lifetime["Average Headshots %"] || null,
        // FACEIT sends clutch rates as fractions ("0.39") and utility damage per round.
        clutch1v1Percent: toPercent(lifetime["1v1 Win Rate"]),
        clutch1v2Percent: toPercent(lifetime["1v2 Win Rate"]),
        utilityDamagePerRound: readNumber(lifetime["Utility Damage per Round"]),
        adr: readNumber(lifetime["ADR"]),
        wins: readNumber(lifetime["Wins"]),
        longestWinStreak: readNumber(lifetime["Longest Win Streak"]),
        currentWinStreak: readNumber(lifetime["Current Win Streak"]),
        entrySuccessPercent: toPercent(lifetime["Entry Success Rate"]),
        flashSuccessPercent: toPercent(lifetime["Flash Success Rate"]),
      },
      maps: readMapStats(stats?.segments ?? []),
      matches: formattedMatches,
      // Which numbers came from FACEIT; lib/services/compare.ts only compares flagged ones.
      verified: {
        elo: cs2Game.faceit_elo != null,
        skillLevel: cs2Game.skill_level != null,
        winRate: Boolean(lifetime["Win Rate %"]),
        kdRatio: Boolean(lifetime["Average K/D Ratio"]),
        recentForm: matchItems.some((m) => (m.stats?.["Result"] ?? m.stats?.["i10"]) !== undefined),
      },
    };
  } catch (err) {
    console.error("[Faceit Service Error]", err);
    return null;
  }
}
