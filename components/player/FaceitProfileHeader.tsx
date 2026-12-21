import React from "react";
import { countryFlag } from "@/lib/countryFlag";
import Image from "next/image";
import { ExternalLink, Flame } from "lucide-react";
import { FaceitSkillBadge } from "@/components/ui/FaceitSkillBadge";
import type { PlayerFaceitData } from "@/types/player";

interface FaceitProfileHeaderProps {
  avatar: string;
  nickname: string;
  region: string;
  elo: PlayerFaceitData["elo"] | null;
  resolvedLevel: number | null;
  // Live /api/faceit response; country/global rankings only come from there.
  faceitData: PlayerFaceitData | null;
  faceitProfileUrl: string;
}

// Top banner of the FACEIT tab: avatar, nickname, Elo, level, rankings and profile link.
export function FaceitProfileHeader({
  avatar,
  nickname,
  region,
  elo,
  resolvedLevel,
  faceitData,
  faceitProfileUrl,
}: FaceitProfileHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-r from-[#14161a] via-[#101216] to-[#0c0d10] p-5 shadow-2xl">
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF5500] to-transparent opacity-80" />
      
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div className="relative">
            {/* FACEIT avatars come from FACEIT's CDN in one small size; shown as-is.
                Without one, show the first letter instead of a broken image. */}
            {avatar ? (
              <Image unoptimized src={avatar} alt={nickname} width={64} height={64} className="h-16 w-16 rounded-xl object-cover border-2 border-white/10 shadow-lg" />
            ) : (
              <div aria-hidden="true" className="h-16 w-16 rounded-xl border-2 border-white/10 shadow-lg bg-[#1e2025] flex items-center justify-center text-2xl font-black text-zinc-400">
                {(nickname || "?")[0].toUpperCase()}
              </div>
            )}
            {resolvedLevel ? (
              <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#1e2025] border border-white/15">
                <FaceitSkillBadge level={resolvedLevel} size={22} />
              </div>
            ) : null}
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-400 uppercase">
              <span className="flex items-center gap-1 font-black text-[#FF5500]">
                <Flame className="w-3.5 h-3.5 fill-[#FF5500]" /> FACEIT
              </span>
              <span>•</span>
              <span className="text-white text-sm font-black">{nickname}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">{region}</span>
            </div>

            <div className="mt-2 flex items-center gap-3">
              <span className="text-2xl font-black tracking-tight text-white font-mono">{elo != null && !isNaN(Number(elo)) ? `${Number(elo).toLocaleString()} ELO` : "UNRANKED"}</span>
              {resolvedLevel ? (
                <span className="rounded border border-[#FF5500]/30 bg-[#FF5500]/10 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#FF5500] uppercase">
                  Level {resolvedLevel}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 md:justify-end">
          {/* Country & Global Ranking */}
          {(() => {
            const countryRank = faceitData?.rankingCountry || faceitData?.country_ranking || faceitData?.player?.ranking_country;
            const globalRank = faceitData?.rankingGlobal || faceitData?.global_ranking || faceitData?.player?.ranking_global;

            return (
              <>
                {countryRank ? (
                  <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 shadow-inner">
                    <span className="text-sm" aria-hidden="true">{countryFlag(faceitData?.country) ?? "🌍"}</span>
                    <div className="flex flex-col text-right font-mono">
                      <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Country</span>
                      <span className="text-xs font-black text-white">#{Number(countryRank).toLocaleString()}</span>
                    </div>
                  </div>
                ) : null}

                {globalRank ? (
                  <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 shadow-inner">
                    <span className="text-xs">🌐</span>
                    <div className="flex flex-col text-right font-mono">
                      <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">Global</span>
                      <span className="text-xs font-black text-white">#{Number(globalRank).toLocaleString()}</span>
                    </div>
                  </div>
                ) : null}
              </>
            );
          })()}

          {/* Darker orange than the FACEIT brand #FF5500 so white text meets 4.5:1 contrast. */}
          <a
            href={faceitProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-[#FF5500]/50 bg-[#CC4400] px-3.5 py-2.5 text-xs font-extrabold tracking-wider text-white uppercase shadow-[0_0_15px_rgba(255,85,0,0.3)] transition-all hover:bg-[#b83d00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 active:scale-95"
          >
            <span>FACEIT Profile</span>
            <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
          </a>
        </div>
      </div>
    </div>
  );
}
