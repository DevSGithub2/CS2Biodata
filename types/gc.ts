// Shapes of Premier/rank records written by the Game Coordinator worker into MongoDB
// ("player_ranks" and "dossiers" collections). Older records use different field
// names, which is why so many fields are optional.

export interface GcRanking {
  rank_type_id?: number; // 6 = Premier, 2 = Wingman (Valve's protobuf ids)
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
  isCalibrated?: boolean;
  rankings?: GcRanking[];
}
