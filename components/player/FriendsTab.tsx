"use client";

// Friends tab: the player's Steam friends from /api/friends with online status and bans.
// Filter (All / Banned / Clean / Online), search by name or SteamID, and sort.
// Clicking a friend opens their own player page.
import { useEffect, useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import type { SteamFriend } from "@/types/player";
import { fetchApi } from "@/lib/fetchApi";
import { FriendRow } from "@/components/player/FriendRow";
import {
  countByFilter,
  FILTER_LABELS,
  matchesFilter,
  matchesSearch,
  SORT_LABELS,
  sortFriends,
  type FriendFilter,
  type FriendSort,
} from "@/components/player/friendsHelpers";

const FILTER_STYLES: Record<FriendFilter, { active: string; badge: string; dot?: string }> = {
  all: { active: "bg-cyan-500/15 border-cyan-400 text-cyan-300", badge: "bg-white/[0.06] text-gray-300" },
  banned: { active: "bg-rose-950/40 border-rose-500 text-rose-300", badge: "bg-rose-950/80 text-rose-400", dot: "text-rose-400" },
  clean: { active: "bg-emerald-950/40 border-emerald-500 text-emerald-300", badge: "bg-emerald-950/80 text-emerald-400", dot: "text-emerald-400" },
  online: { active: "bg-sky-950/40 border-sky-500 text-sky-300", badge: "bg-sky-950/80 text-sky-400", dot: "text-sky-400" },
};

function BanSummary({ friends }: { friends: SteamFriend[] }) {
  const vac = friends.filter((f) => f.vacBans > 0).length;
  const game = friends.filter((f) => f.gameBans > 0).length;
  const community = friends.filter((f) => f.communityBanned).length;
  const banned = friends.filter((f) => f.isBanned).length;
  const percent = friends.length ? ((banned / friends.length) * 100).toFixed(1) : "0";

  const items = [
    { label: "Banned friends", value: `${banned} (${percent}%)`, color: banned ? "text-rose-400" : "text-emerald-400" },
    { label: "VAC bans", value: vac, color: vac ? "text-rose-400" : "text-gray-300" },
    { label: "Game bans", value: game, color: game ? "text-orange-400" : "text-gray-300" },
    { label: "Community bans", value: community, color: community ? "text-amber-400" : "text-gray-300" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {items.map((item) => (
        <div key={item.label} className="px-3 py-2 rounded bg-white/[0.02] border border-white/[0.05]">
          <div className="text-[10px] text-gray-500 uppercase font-bold">{item.label}</div>
          <div className={`text-base font-black ${item.color}`}>{item.value}</div>
        </div>
      ))}
    </div>
  );
}

export function FriendsTab({ steamId64 }: { steamId64: string }) {
  const [friends, setFriends] = useState<SteamFriend[]>([]);
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<FriendFilter>("all");
  const [sort, setSort] = useState<FriendSort>("banned");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!steamId64) return;
    fetchApi<{ friends: SteamFriend[]; isPrivate: boolean }>(`/api/friends?steamId64=${steamId64}`)
      .then((result) => {
        setFriends(result.friends);
        setIsPrivate(result.isPrivate);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [steamId64]);

  const counts = useMemo(() => countByFilter(friends), [friends]);
  const visibleFriends = useMemo(
    () => sortFriends(friends.filter((f) => matchesFilter(f, filter) && matchesSearch(f, search)), sort),
    [friends, filter, search, sort]
  );

  return (
    <div className="rounded-lg bg-[#060a10]/95 border border-white/[0.08] p-4 lg:p-5 space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-black text-white uppercase tracking-wider">Friends Network Audit</h3>
          <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-[10px] text-cyan-300 font-bold">
            {friends.length} FRIENDS
          </span>
        </div>
        <p className="text-[11px] text-gray-500">Live from Steam · VAC, game &amp; community ban check</p>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-cyan-400">
          <Loader2 className="w-7 h-7 animate-spin" />
          <span className="text-xs tracking-widest uppercase">Checking every friend for bans…</span>
        </div>
      ) : failed ? (
        <div className="py-16 text-center text-gray-500 text-xs">Could not load the friends list. Please try again later.</div>
      ) : friends.length === 0 ? (
        <div className="py-16 text-center text-gray-500 text-xs">
          {isPrivate ? "This player's friends list is private on Steam." : "This player has no Steam friends."}
        </div>
      ) : (
        <>
          <BanSummary friends={friends} />

          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080d15] p-2 rounded-md border border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(FILTER_LABELS) as FriendFilter[]).map((key) => {
                const style = FILTER_STYLES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    aria-pressed={filter === key}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-bold uppercase transition-colors ${
                      filter === key ? style.active : "bg-[#090e17] border-white/[0.08] text-gray-400 hover:text-white hover:border-white/20"
                    }`}
                  >
                    {style.dot && <span className={style.dot}>●</span>}
                    {FILTER_LABELS[key]}
                    <span className={`px-1.5 rounded font-mono text-[10px] ${style.badge}`}>{counts[key]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Search friends by name or SteamID"
                  placeholder="Search name or SteamID…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-52 pl-8 pr-2 py-1.5 rounded bg-black/50 border border-white/[0.08] focus:border-cyan-400 text-xs text-gray-200 placeholder-gray-500 focus:outline-none"
                />
              </div>
              <select
                aria-label="Sort friends"
                value={sort}
                onChange={(e) => setSort(e.target.value as FriendSort)}
                className="px-2 py-1.5 rounded bg-black/50 border border-white/[0.08] focus:border-cyan-400 text-xs text-gray-300 focus:outline-none cursor-pointer"
              >
                {(Object.keys(SORT_LABELS) as FriendSort[]).map((key) => (
                  <option key={key} value={key}>
                    {SORT_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {visibleFriends.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-xs">No friends match this filter or search.</div>
          ) : (
            <div
              className="grid grid-cols-1 xl:grid-cols-2 gap-1.5 max-h-[640px] overflow-y-auto pr-1.5 content-start"
              style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(0, 229, 255, 0.3) rgba(255, 255, 255, 0.02)" }}
            >
              {visibleFriends.map((friend) => (
                <FriendRow key={friend.steamid} friend={friend} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
