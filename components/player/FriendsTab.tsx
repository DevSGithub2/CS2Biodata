"use client";

// Friends tab: the player's Steam friends from /api/friends with each friend's ban status,
// filterable by All / Banned / Clean. Clicking a friend opens their own player page.
import Link from "next/link";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLink, Loader2 } from "lucide-react";
import { steamAvatarLoader } from "@/lib/steamImageLoader";
import type { SteamFriend } from "@/types/player";
import { fetchApi } from "@/lib/fetchApi";

type FriendFilter = "all" | "banned" | "clean";

function hasAnyBan(friend: SteamFriend): boolean {
  return Boolean(friend.isBanned || friend.vacBanned || friend.communityBanned);
}

const FILTER_BUTTON_STYLES: Record<FriendFilter, { active: string; idle: string; badge: string; dot?: string }> = {
  all: {
    active: "bg-cyan-500/15 border border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,255,204,0.15)]",
    idle: "bg-[#090e17] border border-white/[0.08] text-gray-400 hover:text-white hover:border-white/20",
    badge: "bg-white/[0.06] text-[10px] text-gray-300 font-mono",
  },
  banned: {
    active: "bg-rose-950/40 border border-rose-500 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.25)]",
    idle: "bg-[#090e17] border border-white/[0.08] text-gray-400 hover:text-rose-300 hover:border-rose-500/30",
    badge: "bg-rose-950/80 text-[10px] text-rose-400 border border-rose-500/30 font-mono font-black",
    dot: "text-rose-400",
  },
  clean: {
    active: "bg-emerald-950/40 border border-emerald-500 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]",
    idle: "bg-[#090e17] border border-white/[0.08] text-gray-400 hover:text-emerald-300 hover:border-emerald-500/30",
    badge: "bg-emerald-950/80 text-[10px] text-emerald-400 border border-emerald-500/30 font-mono font-bold",
    dot: "text-emerald-400",
  },
};

const FILTER_LABELS: Record<FriendFilter, string> = { all: "All", banned: "Banned", clean: "Clean" };

function FriendRow({ friend }: { friend: SteamFriend }) {
  const banned = hasAnyBan(friend);

  return (
    <div
      className={`flex items-center justify-between p-3 rounded-lg border transition-all select-none ${
        banned
          ? "bg-[#14080b]/60 border-rose-500/30 hover:border-rose-500/60 shadow-[0_0_15px_rgba(244,63,94,0.06)]"
          : "bg-[#090d14]/70 border-white/[0.06] hover:border-white/20 hover:bg-[#0c121d]"
      }`}
    >
      <Link href={`/player/${friend.steamid}`} className="flex items-center gap-3.5 min-w-0 flex-1 cursor-pointer group">
        <div
          className={`relative w-10 h-10 rounded-md border overflow-hidden flex items-center justify-center font-bold text-sm text-white shrink-0 bg-black/60 shadow-md group-hover:scale-105 transition-transform ${
            banned ? "border-rose-500/60 ring-1 ring-rose-500/30" : "border-white/[0.12] group-hover:border-cyan-400"
          }`}
        >
          {friend.avatar ? (
            <Image
              loader={steamAvatarLoader}
              src={friend.avatar}
              alt={friend.personaname || "User"}
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          ) : (
            (friend.personaname || "?")[0]
          )}
        </div>

        <div className="min-w-0 flex flex-col justify-center gap-1">
          <div className="text-sm font-black text-gray-100 group-hover:text-cyan-300 transition-colors truncate max-w-[280px] sm:max-w-md leading-none">
            {friend.personaname || "Steam User"}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-500">
            <span className="text-gray-400">{friend.relationship || "Friend"}</span>
            <span aria-hidden="true" className="text-gray-700">•</span>
            <span className="font-mono text-gray-500 text-[10px] group-hover:text-cyan-400 transition-colors">{friend.steamid}</span>
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-3 shrink-0 ml-3">
        {banned ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-950/80 border border-rose-500/50 text-rose-300 text-[10px] font-black uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            <span>{friend.banType || "BANNED"}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>CLEAN</span>
          </div>
        )}

        <a
          href={friend.profileurl || `https://steamcommunity.com/profiles/${friend.steamid}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] hover:border-cyan-400/50 text-gray-400 hover:text-white transition-all active:scale-95"
          title="Open Steam Profile"
        >
          <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
        </a>
      </div>
    </div>
  );
}

export function FriendsTab({ steamId64 }: { steamId64: string }) {
  const [friends, setFriends] = useState<SteamFriend[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FriendFilter>("all");

  useEffect(() => {
    if (!steamId64) return;
    fetchApi<{ friends: SteamFriend[] }>(`/api/friends?steamId64=${steamId64}`)
      .then((result) => setFriends(result.friends))
      // On failure the tab shows its empty state, as before.
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [steamId64]);

  // The badge counts keep the old rule (isBanned / vacBanned) while the list filter
  // also counts community bans, exactly as before the split.
  const counts: Record<FriendFilter, number> = {
    all: friends.length,
    banned: friends.filter((f) => f.isBanned || f.vacBanned).length,
    clean: friends.filter((f) => !f.isBanned && !f.vacBanned).length,
  };

  const visibleFriends = friends.filter((f) => {
    if (filter === "banned") return hasAnyBan(f);
    if (filter === "clean") return !hasAnyBan(f);
    return true;
  });

  return (
    <div className="rounded-lg bg-[#060a10]/95 border border-white/[0.08] p-5 lg:p-6 space-y-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/[0.08] gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-black text-white uppercase tracking-wider">Friends Network Audit</h3>
            <span className="px-2.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-[10px] text-cyan-300 font-bold">
              {friends.length} OPERATIVES
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">Steam friends list • VAC &amp; game ban check for each friend</p>
        </div>

        <div className="flex items-center gap-1.5">
          {(Object.keys(FILTER_LABELS) as FriendFilter[]).map((key) => {
            const style = FILTER_BUTTON_STYLES[key];
            return (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-bold uppercase transition-all whitespace-nowrap ${
                  filter === key ? style.active : style.idle
                }`}
              >
                {style.dot && <span className={style.dot}>●</span>}
                <span>{FILTER_LABELS[key]}</span>
                <span className={`px-1.5 py-0.2 rounded ${style.badge}`}>{counts[key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-cyan-400">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span className="text-xs tracking-widest uppercase">Batch-auditing friend network for VAC sanctions...</span>
        </div>
      ) : friends.length === 0 ? (
        <div className="py-20 text-center text-gray-500 text-xs">No friends returned or Steam profile network privacy is restricted.</div>
      ) : (
        <div
          className="space-y-2 max-h-[720px] overflow-y-auto pr-2"
          style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(0, 229, 255, 0.3) rgba(255, 255, 255, 0.02)" }}
        >
          {visibleFriends.map((friend, idx) => (
            <FriendRow key={idx} friend={friend} />
          ))}
        </div>
      )}
    </div>
  );
}
