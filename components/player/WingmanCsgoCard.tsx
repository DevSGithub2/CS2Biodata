import React from "react";
import Image from "next/image";
import { getRankBadgePath } from "@/lib/cs2-assets";
import type { ModeRank } from "@/types/player";

// Wingman rank and the legacy CS:GO best rank.
export function WingmanCsgoCard({ wingman, csgo }: { wingman: ModeRank; csgo: ModeRank }) {
  return (
  <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-4 space-y-3 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
    <div className="flex items-center justify-between py-1.5 px-1">
      <div className="flex items-center gap-2">
        <span className="text-xs font-black text-white tracking-widest uppercase">
          WINGMAN
        </span>
      </div>
      <div className="text-xs font-mono text-gray-300 font-bold">
        {wingman.wins !== undefined && wingman.wins !== null ? `${wingman.wins} WINS` : "0 WINS"}
      </div>
      <div className="flex items-center gap-6">
        <div className="w-14 text-center">
          {getRankBadgePath(wingman.rankId) ? (
    <div className="flex items-center justify-center w-16 h-7">
<Image
  src={getRankBadgePath(wingman.rankId)!}
  alt="Wingman Current"
  width={64}
  height={24}
  className="h-6 w-auto object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
/>
    </div>
  ) : (
            <span className="text-[10px] text-gray-500 font-bold bg-white/[0.04] px-2 py-0.5 rounded border border-white/[0.06]">
              EXPIRED
            </span>
          )}
        </div>
        <div className="w-14 text-center">
          {getRankBadgePath(wingman.bestRankId) ? (
    <div className="flex items-center justify-center w-16 h-7">
<Image
  src={getRankBadgePath(wingman.bestRankId)!}
  alt="Wingman Best"
  width={64}
  height={24}
  className="h-6 w-auto object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]"
/>
    </div>
  ) : (
            <span className="text-[10px] text-gray-500 font-bold">—</span>
          )}
        </div>
      </div>
    </div>

    <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.04] px-1">
      <span className="text-xs font-black text-gray-400 tracking-widest uppercase">
        CS:GO
      </span>
      <div className="text-xs font-mono text-gray-400">
        {csgo.wins !== undefined && csgo.wins !== null ? `${csgo.wins} WINS` : "—"}
      </div>
      <div className="flex items-center gap-6">
        <div className="w-14 text-center text-[10px] text-gray-500 font-bold">
          —
        </div>
        <div className="w-14 text-center text-[10px] text-gray-500 font-bold">
          {getRankBadgePath(csgo.bestRankId) ? (
            <div className="relative w-14 h-6 mx-auto">
              <Image
                src={getRankBadgePath(csgo.bestRankId)!}
                alt="CSGO Best"
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          ) : (
            "—"
          )}
        </div>
      </div>
    </div>
  </div>
  );
}
