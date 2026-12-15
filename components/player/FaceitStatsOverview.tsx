import React from "react";
import { FaceitSkillBadge } from "@/components/ui/FaceitSkillBadge";
import { getFaceitLevelFromElo } from "@/lib/cs2-assets";
import type { FaceitTabMatch, PlayerFaceitData } from "@/types/player";

interface FaceitStatsOverviewProps {
  activeFaceit: PlayerFaceitData | null | undefined;
  elo: PlayerFaceitData["elo"] | null;
  resolvedLevel: number;
  lifetime: NonNullable<PlayerFaceitData["lifetime"]>;
  matches: FaceitTabMatch[];
  peakElo: number;
  recentForm: string[];
}

// Middle card of the FACEIT tab: registration date, lifetime stats grid and recent W/L form.
// Note: the hard-coded fallback numbers are a known issue, to be fixed with the FACEIT data work.
export function FaceitStatsOverview({
  activeFaceit,
  elo,
  resolvedLevel,
  lifetime,
  matches,
  peakElo,
  recentForm,
}: FaceitStatsOverviewProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-5 shadow-2xl backdrop-blur-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        
        {/* LEFT: Registered & Country */}
        <div className="flex lg:flex-col gap-6 lg:gap-3 shrink-0 pr-6 lg:border-r lg:border-white/[0.06]">
          <div>
            <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">REGISTERED</div>
            <div className="text-sm font-black text-white font-mono mt-0.5">
              {activeFaceit?.activated_at ? new Date(activeFaceit.activated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Jul 26, 2019"}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">COUNTRY</div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-white font-mono mt-0.5">
              <span>🇮🇳</span>
              <span className="text-zinc-400 font-normal">/ en</span>
            </div>
          </div>
        </div>

        {/* MIDDLE: Stats Matrix */}
        <div className="flex-1 space-y-3">
          {/* Mode Indicator */}
          <div className="flex items-center gap-4 text-xs font-mono font-bold tracking-wider border-b border-white/[0.06] pb-1.5">
            <span className="text-zinc-500 cursor-not-allowed">CSGO</span>
            <span className="text-white border-b-2 border-white pb-1.5 -mb-2">CS2</span>
          </div>

          {/* Matrix Data Rows */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-3 gap-x-4">
            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">ELO</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-base font-black text-white font-mono">{elo || 1558}</span>
                <FaceitSkillBadge level={resolvedLevel} size={18} />
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">WINRATE</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                {lifetime?.winRate ? `${lifetime.winRate}%` : "59.57%"}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">HS%</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                {lifetime?.headshots ? `${lifetime.headshots}%` : "54%"}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">ADR</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                {matches?.[0]?.adr || "91.7"}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">CLUTCH 1V1/2</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                46% / 20%
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">PEAK ELO</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-base font-black text-white font-mono">{peakElo}</span>
                <FaceitSkillBadge level={getFaceitLevelFromElo(peakElo)} size={18} />
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">MATCHES</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                {lifetime?.matches || (matches?.length ? matches.length : "94")}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">KD</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                {lifetime?.kdRatio || "1.17"}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">UDR</div>
              <div className="text-base font-black text-white font-mono mt-0.5">
                6.7
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">LAST MATCH</div>
              <div className="text-xs font-bold text-white font-mono mt-1 truncate">
                {matches?.[0]?.date ? matches[0].date.split(" ")[0] : "Sep 16, 2026"}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Recent 5 Form Streak */}
        <div className="shrink-0 pl-0 lg:pl-6 lg:border-l lg:border-white/[0.06]">
          <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">RECENT</div>
          <div className="flex items-center gap-2 mt-2 font-mono font-black text-sm">
            {recentForm.map((res: string, idx: number) => (
              <span
                key={idx}
                className={res === "W" ? "text-emerald-400" : "text-rose-400"}
              >
                {res}
              </span>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
