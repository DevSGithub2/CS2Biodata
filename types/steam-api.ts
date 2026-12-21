// Raw response shapes from the Steam Web API and Steam Community, limited to the
// fields this project reads. Player profiles use PlayerSummary from types/cs2.ts.

// One entry of ISteamUser/GetFriendList
export interface SteamFriendListEntry {
  steamid: string;
  relationship?: string;
  friend_since?: number;
}

// One entry of ISteamUser/GetPlayerBans (note Steam's PascalCase field names)
export interface SteamPlayerBans {
  SteamId: string;
  CommunityBanned?: boolean;
  VACBanned?: boolean;
  NumberOfVACBans?: number;
  DaysSinceLastBan?: number;
  NumberOfGameBans?: number;
  EconomyBan?: string;
}

export interface SteamInventoryTag {
  category?: string;
  internal_name?: string;
  // Steam now sends the readable value as localized_tag_name; older responses used name.
  localized_tag_name?: string;
  name?: string;
  color?: string;
}

// One entry of "descriptions" in steamcommunity.com/inventory/<id>/730/2
export interface SteamInventoryDescription {
  classid: string;
  instanceid: string;
  market_name?: string;
  name?: string;
  type?: string;
  name_color?: string;
  actions?: { link?: string }[];
  icon_url?: string;
  icon_url_large?: string;
  tradable?: number;
  marketable?: number;
  tags?: SteamInventoryTag[];
  fraudwarnings?: string[];
  descriptions?: { value?: string }[];
}

export interface SteamInventoryAsset {
  assetid: string;
  classid: string;
  instanceid: string;
}

export interface SteamInventoryPage {
  assets?: SteamInventoryAsset[];
  descriptions?: SteamInventoryDescription[];
  more_items?: number | boolean;
  last_assetid?: string;
}

// One stat of ISteamUserStats/GetUserStatsForGame (appid 730)
export interface SteamUserStat {
  name: string;
  value: number;
}

// One game of IPlayerService/GetOwnedGames
export interface SteamOwnedGame {
  appid: number;
  playtime_forever?: number;
}
