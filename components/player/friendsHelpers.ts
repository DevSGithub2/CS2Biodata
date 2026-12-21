// Display helpers for the Friends tab: filters, sorting and readable labels.
import type { FriendStatus, SteamFriend } from "@/types/player";

export type FriendFilter = "all" | "banned" | "clean" | "online";
export type FriendSort = "banned" | "newest" | "oldest" | "name";

export const FILTER_LABELS: Record<FriendFilter, string> = {
  all: "All",
  banned: "Banned",
  clean: "Clean",
  online: "Online",
};

export const SORT_LABELS: Record<FriendSort, string> = {
  banned: "Banned first",
  newest: "Newest friends",
  oldest: "Oldest friends",
  name: "Name (A–Z)",
};

const isOnline = (friend: SteamFriend): boolean => ["in-game", "online", "away"].includes(friend.status);

export function matchesFilter(friend: SteamFriend, filter: FriendFilter): boolean {
  if (filter === "banned") return friend.isBanned;
  if (filter === "clean") return !friend.isBanned;
  if (filter === "online") return isOnline(friend);
  return true;
}

export function countByFilter(friends: SteamFriend[]): Record<FriendFilter, number> {
  return {
    all: friends.length,
    banned: friends.filter((f) => f.isBanned).length,
    clean: friends.filter((f) => !f.isBanned).length,
    online: friends.filter(isOnline).length,
  };
}

export function matchesSearch(friend: SteamFriend, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || friend.personaname.toLowerCase().includes(q) || friend.steamid.includes(q);
}

// Ties fall back to SteamID so the order never changes between refreshes.
export function sortFriends(friends: SteamFriend[], sort: FriendSort): SteamFriend[] {
  const bySteamId = (a: SteamFriend, b: SteamFriend) => a.steamid.localeCompare(b.steamid);
  const comparators: Record<FriendSort, (a: SteamFriend, b: SteamFriend) => number> = {
    banned: (a, b) => Number(b.isBanned) - Number(a.isBanned) || b.friendSince - a.friendSince || bySteamId(a, b),
    newest: (a, b) => b.friendSince - a.friendSince || bySteamId(a, b),
    oldest: (a, b) => (a.friendSince || Infinity) - (b.friendSince || Infinity) || bySteamId(a, b),
    name: (a, b) => a.personaname.localeCompare(b.personaname, undefined, { sensitivity: "base" }) || bySteamId(a, b),
  };
  return [...friends].sort(comparators[sort]);
}

// 7432 days → "20 yr ago". Steam only gives days since the most recent ban.
export function banAgeLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days < 1) return "today";
  if (days < 31) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)} mo ago`;
  return `${Math.floor(days / 365)} yr ago`;
}

export interface BanBadge {
  label: string;
  tone: "vac" | "game" | "community";
}

export function banBadges(friend: SteamFriend): BanBadge[] {
  const badges: BanBadge[] = [];
  if (friend.vacBans > 0) badges.push({ label: friend.vacBans > 1 ? `VAC ×${friend.vacBans}` : "VAC", tone: "vac" });
  if (friend.gameBans > 0) badges.push({ label: friend.gameBans > 1 ? `GAME ×${friend.gameBans}` : "GAME BAN", tone: "game" });
  if (friend.communityBanned) badges.push({ label: "COMMUNITY", tone: "community" });
  return badges;
}

export function friendSinceLabel(friendSince: number): string | null {
  if (!friendSince) return null;
  return new Date(friendSince * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export const STATUS_STYLES: Record<FriendStatus, { dot: string; text: string; label: string }> = {
  "in-game": { dot: "bg-emerald-400", text: "text-emerald-400", label: "In game" },
  online: { dot: "bg-sky-400", text: "text-sky-400", label: "Online" },
  away: { dot: "bg-amber-400", text: "text-amber-400", label: "Away" },
  offline: { dot: "bg-gray-600", text: "text-gray-500", label: "Offline" },
  private: { dot: "bg-gray-700", text: "text-gray-600", label: "Private" },
};
