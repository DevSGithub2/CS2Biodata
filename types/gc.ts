// Shapes of Premier/rank records written by the Game Coordinator worker into MongoDB
// ("player_ranks" and "dossiers" collections). Older records use different field
// names, which is why so many fields are optional.

export interface GcRanking {
  rank_type_id?: number; // 11 = Premier (rank_id is the CS Rating), 7 = Wingman (Valve's protobuf ids)
  rank_id?: number;
  wins?: number;
}

export interface PremierBlock {
  activeSeason?: { rating?: number; wins?: number };
  rating?: number;
  wins?: number;
  seasons?: unknown[];
}

export interface StoredDossier {
  _id?: unknown;
  rankings?: GcRanking[];
  premier?: PremierBlock;
  premierRating?: number;
  premier_rank?: number;
  premierWins?: number;
}

export interface PlayerRankRecord {
  _id?: unknown;
  steamId64?: string;
  premier?: PremierBlock;
  premierRating?: number;
  premierWins?: number;
  wingman?: { rankId?: number; bestRankId?: number; wins?: number };
  // Only saved when the GC sent them; the player page hides them otherwise.
  commendations?: { friendly: number; teacher: number; leader: number };
  playerLevel?: number;
  isCalibrated?: boolean;
  rankings?: GcRanking[];
}
