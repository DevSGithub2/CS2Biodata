// One friend in the Friends tab: avatar, name, online status, friendship date and bans.
import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { steamAvatarLoader } from "@/lib/steamImageLoader";
import type { SteamFriend } from "@/types/player";
import { banAgeLabel, banBadges, friendSinceLabel, STATUS_STYLES, type BanBadge } from "@/components/player/friendsHelpers";

const BAN_TONES: Record<BanBadge["tone"], string> = {
  vac: "bg-rose-950/80 border-rose-500/60 text-rose-300",
  game: "bg-orange-950/70 border-orange-500/50 text-orange-300",
  community: "bg-amber-950/60 border-amber-500/40 text-amber-300",
};

export function FriendRow({ friend }: { friend: SteamFriend }) {
  const status = STATUS_STYLES[friend.status];
  const since = friendSinceLabel(friend.friendSince);
  const badges = banBadges(friend);
  const banAge = banAgeLabel(friend.daysSinceLastBan);

  return (
    <div
      className={`flex items-center justify-between gap-3 px-3 py-2 rounded-md border transition-colors ${
        friend.isBanned
          ? "bg-[#14080b]/60 border-rose-500/30 hover:border-rose-500/60"
          : "bg-[#090d14]/70 border-white/[0.06] hover:border-white/20 hover:bg-[#0c121d]"
      }`}
    >
      <Link href={`/player/${friend.steamid}`} className="flex items-center gap-3 min-w-0 flex-1 group">
        <div className="relative shrink-0">
          <div
            className={`w-9 h-9 rounded border overflow-hidden flex items-center justify-center text-sm font-bold text-white bg-black/60 ${
              friend.isBanned ? "border-rose-500/60" : "border-white/[0.12] group-hover:border-cyan-400"
            }`}
          >
            {friend.avatar ? (
              <Image
                loader={steamAvatarLoader}
                src={friend.avatar}
                alt=""
                width={36}
                height={36}
                className="w-full h-full object-cover"
              />
            ) : (
              friend.personaname[0]
            )}
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#090d14] ${status.dot}`}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0">
          <div className="text-[13px] font-bold text-gray-100 group-hover:text-cyan-300 transition-colors truncate">
            {friend.personaname}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-gray-500 truncate">
            <span className={status.text}>
              {friend.status === "in-game" && friend.gameName ? friend.gameName : status.label}
            </span>
            {since && (
              <>
                <span aria-hidden="true" className="text-gray-700">•</span>
                <span>Friends since {since}</span>
              </>
            )}
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-1.5 shrink-0">
        {badges.length > 0 ? (
          <div className="flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-1">
              {badges.map((badge) => (
                <span
                  key={badge.tone}
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-black uppercase tracking-wider ${BAN_TONES[badge.tone]}`}
                >
                  {badge.label}
                </span>
              ))}
            </div>
            {banAge && <span className="hidden sm:inline text-[9px] text-gray-500">last ban {banAge}</span>}
          </div>
        ) : (
          <span className="px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[9px] font-bold uppercase tracking-wider">
            Clean
          </span>
        )}

        <a
          href={friend.profileurl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-1.5 rounded bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] hover:border-cyan-400/50 text-gray-400 hover:text-white transition-colors"
          aria-label={`Open ${friend.personaname}'s Steam profile`}
        >
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
