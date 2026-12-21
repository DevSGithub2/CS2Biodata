import type { FriendStatus } from "@/lib/services/friends";
import type { FaceitMapStats } from "@/lib/services/faceit";

// The player page data: the /api/player/audit response merged with /api/gc/player-rank.
// Older stored records use other field names (snake_case, lowercase Steam names), so the
// components read several alternatives and every field here is optional.

export interface PlayerBans {
  vacBanned?: boolean;
  vac_banned?: boolean;
  numberOfVacBans?: number;
  numberOfVACBans?: number;
  numberOfGameBans?: number;
  communityBanned?: boolean;
  community_banned?: boolean;
  economyBan?: string;
  daysSinceLastBan?: number;
}

export interface Commendations {
  friendly?: number;
  leader?: number;
  teacher?: number;
  cmd_friendly?: number;
  cmd_leader?: number;
  cmd_teaching?: number;
}

export interface PremierSeason {
  name?: string;
  rating?: number;
  wins?: number;
  bestRating?: number;
  lastUpdated?: string;
}

// A past Premier season as listed in the Skill Groups tab.
export interface PremierSeasonHistoryItem {
  season: string;
  year?: string;
  wins?: number;
  currentRating?: number;
  bestRating?: number;
}

export interface PremierData {
  activeSeason?: PremierSeason;
  rating?: number;
  score?: number;
  wins?: number;
  seasons?: PremierSeasonHistoryItem[];
}

export interface RankEntry {
  rank_type_id?: number;
  rank_id?: number;
  score?: number;
  wins?: number;
}

export interface MapRankEntry {
  mapId: string;
  name?: string;
  wins?: number;
  rankId?: number;
  bestRankId?: number;
}

export interface ModeRank {
  wins?: number | null;
  rankId?: number;
  bestRankId?: number;
}

// One match in the FACEIT tab (from /api/faceit, see lib/services/faceit.ts).
export interface FaceitTabMatch {
  id?: string;
  finishedAt?: string | null; // ISO date; formatted in the browser (lib/formatDate.ts)
  isWin?: boolean;
  result?: string;
  score?: string | null;
  hsPercent?: number | null;
  // Kills per round (FACEIT "K/R Ratio").
  krRatio?: number | null;
  mvps?: number | null;
  multiKills?: { triple: number; quadro: number; penta: number };
  kda?: string;
  kd?: number;
  adr?: number | null;
  map?: string;
}

// FACEIT data as /api/faceit returns it, plus older field names some records still use.
export interface PlayerFaceitData {
  registered?: boolean;
  nickname?: string;
  player_id?: string;
  avatar?: string;
  country?: string;
  region?: string;
  elo?: number | null;
  faceit_elo?: number;
  faceitElo?: number;
  level?: number;
  skillLevel?: number | null;
  skill_level?: number;
  activated_at?: string;
  lifetime?: {
    matches?: number | string | null;
    winRate?: string | null;
    kdRatio?: number | string | null;
    headshots?: string | null;
    clutch1v1Percent?: number | null;
    clutch1v2Percent?: number | null;
    utilityDamagePerRound?: number | null;
    adr?: number | null;
    wins?: number | null;
    longestWinStreak?: number | null;
    currentWinStreak?: number | null;
    entrySuccessPercent?: number | null;
    flashSuccessPercent?: number | null;
  };
  maps?: FaceitMapStats[];
  matches?: FaceitTabMatch[];
  rankingCountry?: number;
  country_ranking?: number;
  rankingGlobal?: number;
  global_ranking?: number;
  player?: { ranking_country?: number; ranking_global?: number };
}

export interface SteamProfileData {
  steamId64?: string;
  steamid?: string;
  steamId?: string;
  personaName?: string;
  personaname?: string;
  avatar?: string;
  avatarfull?: string;
  country?: string;
  loccountrycode?: string;
  profileUrl?: string;
  profileurl?: string;
  customURL?: string;
  vanity?: string;
  timeCreated?: number;
  timecreated?: number;
  personaState?: number;
  personastate?: number;
  status?: FriendStatus;
  gameName?: string | null;
  steamLevel?: number;
  level?: number;
  playerLevel?: number;
  xpLevel?: number;
  friendsCount?: number;
  friends?: unknown[];
  playtimeHours?: number;
  playtimeTotalHours?: number;
  cs2Playtime?: number | string;
  cs2RecentHours?: number;
  isPublic?: boolean;
  premier_rank?: number;
  bans?: PlayerBans;
  commendations?: Commendations;
  faceit?: PlayerFaceitData;
  premier?: PremierData;
}

export interface PlayerPageData {
  steamId64?: string;
  steam?: SteamProfileData;
  player?: SteamProfileData;
  bans?: PlayerBans;
  faceit?: PlayerFaceitData;
  faceitElo?: number;
  premier?: PremierData;
  premierRating?: number;
  premierWins?: number;
  premier_rank?: number;
  wins?: number;
  rankings?: RankEntry[];
  mapRanks?: MapRankEntry[];
  wingman?: ModeRank;
  csgo?: ModeRank;
  commendations?: Commendations;
  gc?: { commendations?: Commendations };
  steamLevel?: number;
  level?: number;
  playerLevel?: number;
  xpLevel?: number;
  cs2ProfileRank?: number;
  cs2RecentHours?: number;
  timeCreated?: number;
  yearsOld?: number;
  friendsCount?: number;
  friends?: unknown[];
  playtimeHours?: number;
  playtimeTotalHours?: number;
  stats?: { playtime?: number | string };
  loccountrycode?: string;
}

// One item from GET /api/inventory.
export interface InventoryItem {
  id: string;
  name: string;
  type: string;
  weapon?: string;
  wear?: string | null;
  rarity?: string | null;
  quality?: string | null;
  icon?: string;
  rarityColor?: string;
  rarityScore?: number;
  nametag?: string;
  stickers?: string;
  tradable?: boolean;
  marketable?: boolean;
}

// One friend from GET /api/friends.
export type { FriendWithBans as SteamFriend, FriendStatus } from "@/lib/services/friends";

interface ValveMatchPlayer {
  kills?: number;
  deaths?: number;
  assists?: number;
  headshots?: number;
  mvps?: number;
}

// One match from GET /api/valve-history (older stored matches use different field names).
export interface ValveMatchSummary {
  id?: string;
  matchId?: string;
  shareCode?: string;
  map?: string;
  score?: string;
  scoreTeam1?: number;
  scoreTeam2?: number;
  result?: string;
  win?: boolean;
  winnerTeam?: number;
  kills?: number;
  deaths?: number;
  assists?: number;
  headshots?: number;
  headshotPct?: number;
  mvps?: number;
  players?: ValveMatchPlayer[];
  date?: string;
  playedAt?: string;
  matchTime?: string;
}

// GET /api/player/stats
// GET /api/player/stats (lib/services/combatStats.ts). null parts are not available.
export type { CombatStatsResult as CombatStats } from "@/lib/services/combatStats";
