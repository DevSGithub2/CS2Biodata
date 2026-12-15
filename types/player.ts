// Shapes of the data the player page tabs read. Fields are optional where the
// API (or older records in MongoDB) may leave them out.

// The parts of the /api/player/audit response that the tabs use.
export interface PlayerBans {
  vacBanned?: boolean;
  numberOfVacBans?: number;
  communityBanned?: boolean;
  economyBan?: string;
}

export interface PlayerPageData {
  steamId64?: string;
  bans?: PlayerBans;
  steam?: {
    steamId64?: string;
    isPublic?: boolean;
    bans?: PlayerBans;
  };
}

// One item from GET /api/inventory.
export interface InventoryItem {
  id: string;
  name: string;
  type: string;
  weapon?: string;
  wear?: string;
  icon?: string;
  rarityColor?: string;
  rarityScore?: number;
  nametag?: string;
  stickers?: string;
  tradable?: boolean;
  marketable?: boolean;
}

// One friend from GET /api/friends.
export interface SteamFriend {
  steamid: string;
  personaname?: string;
  avatar?: string;
  profileurl?: string;
  isBanned?: boolean;
  banType?: string;
  vacBanned?: boolean;
  communityBanned?: boolean;
  relationship?: string;
}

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
export interface CombatStats {
  kdRatio?: number;
  adr?: number;
  headshotPct?: number;
  totalKills?: number;
}
