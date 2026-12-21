// Raw response shapes from the FACEIT Data API v4 (https://open.faceit.com/data/v4),
// limited to the fields this project reads. FACEIT sends most stats as strings.

export type FaceitStatMap = Record<string, string | undefined>;

// GET /players?game=cs2&game_player_id=<steamId64>
export interface FaceitPlayerProfile {
  player_id: string;
  nickname?: string;
  avatar?: string;
  cover_image?: string;
  country?: string;
  faceit_url?: string;
  activated_at?: string; // ISO date the FACEIT account was created
  membership_type?: string;
  settings?: { bio?: string };
  games?: {
    cs2?: { faceit_elo?: number; skill_level?: number; region?: string };
  };
}

export interface FaceitStatsSegment {
  type?: string;
  label?: string;
  // Map picture URL (segments of type "Map").
  img_regular?: string;
  mode?: string;
  stats?: FaceitStatMap;
}

// GET /players/<id>/stats/cs2
export interface FaceitPlayerStats {
  lifetime?: FaceitStatMap;
  segments?: FaceitStatsSegment[];
}

export interface FaceitTeamPlayer {
  player_id: string;
  player_stats?: FaceitStatMap;
}

// One item of GET /players/<id>/history
export interface FaceitHistoryMatch {
  match_id: string;
  finished_at?: number;
  results?: { winner?: string; score?: Record<string, number> };
  teams?: Record<string, { players?: FaceitTeamPlayer[] }>;
  voting?: { map?: { pick?: string[] } };
}

export interface FaceitHistoryResponse {
  items?: FaceitHistoryMatch[];
}

// GET /matches/<id>/stats
export interface FaceitMatchStatsResponse {
  rounds?: { teams?: { players?: FaceitTeamPlayer[] }[] }[];
}

// One item of GET /players/<id>/games/cs2/stats (per-match stats, newest first).
// Everything is inside "stats", e.g. "Match Id", "Map", "Result", "Score", "Kills",
// "Headshots %", "Created At" (ISO string) and "Match Finished At" (a number: ms since 1970).
// There is no per-match Elo in this endpoint.
export interface FaceitGameStatsItem {
  stats?: Record<string, string | number | undefined>;
}
