import React from "react";
import { ExternalLink } from "lucide-react";
import { FaceitSkillBadge } from "@/components/ui/FaceitSkillBadge";
import { FallbackImage } from "@/components/ui/FallbackImage";
import { getFaceitLevelFromElo, getMapThumbnail } from "@/lib/cs2-assets";
import type { FaceitTabMatch } from "@/types/player";

interface FaceitMatchTableProps {
  loading: boolean;
  matches: FaceitTabMatch[];
  // Used for rows that have no Elo of their own.
  skillLevel: number | string;
  nickname: string;
}

// Recent FACEIT matches, one row each, with a link to the FACEIT match room.
export function FaceitMatchTable({ loading, matches, skillLevel, nickname }: FaceitMatchTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0e1014] shadow-2xl">
      {/* min width keeps the 12-column table readable; on phones it scrolls sideways */}
      <div className="min-w-[720px]">
      <div className="grid grid-cols-12 items-center gap-2 border-b border-white/[0.08] bg-black/60 px-4 py-3 text-[11px] font-black uppercase tracking-wider text-zinc-400">
        <div className="col-span-2">Date</div>
        <div className="col-span-2">Score</div>
        <div className="col-span-2">Level / Elo</div>
        <div className="col-span-1">Rating</div>
        <div className="col-span-2">K / D / A</div>
        <div className="col-span-1">K/D</div>
        <div className="col-span-1">ADR</div>
        <div className="col-span-1 text-right">Map / Room</div>
      </div>

      <div className="max-h-[620px] overflow-y-auto divide-y divide-white/[0.04]">
        {loading ? (
          <div className="py-16 px-4 text-left lg:text-center text-xs text-zinc-500 font-mono">Loading real-time FACEIT data...</div>
        ) : matches.length === 0 ? (
          <div className="py-16 px-4 text-left lg:text-center text-xs text-zinc-500 font-mono">No recent match history found.</div>
        ) : (
          matches.map((m) => {
            const rowElo = Number(m.elo || m.playerElo || m.eloAfter || 0);
            const rowLvl = rowElo > 0 ? getFaceitLevelFromElo(rowElo) : (Number(m.skillLevel || m.skill_level || skillLevel) || 1);
            const mapThumb = getMapThumbnail(m.map);
            const roomUrl = m.id && m.id.length > 5 
              ? `https://www.faceit.com/en/cs2/room/${m.id}` 
              : `https://www.faceit.com/en/players/${nickname}`;

            return (
              <div key={m.id} className="relative grid grid-cols-12 items-center gap-2 px-4 py-3 text-xs transition hover:bg-white/[0.03]">
                {/* Left Result Indicator Strip */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${m.isWin ? "bg-emerald-500" : "bg-rose-500"}`} />
                
                {/* Date & Time */}
                <div className="col-span-2 flex flex-col font-mono">
                  <span className="font-bold text-white">{m.date}</span>
                  <span className="text-[10px] text-zinc-500">{m.time}</span>
                </div>

                {/* Score & W/L Badge */}
                <div className="col-span-2 flex items-center gap-2">
                  <span className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-black uppercase ${
                    m.isWin ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                  }`}>
                    {m.isWin ? "W" : "L"}
                  </span>
                  <span className="font-black tracking-tight text-white font-mono">{m.score}</span>
                </div>

                {/* Level Badge & Elo */}
                <div className="col-span-2 flex items-center gap-2.5">
                  <FaceitSkillBadge level={rowLvl} size={22} />
                  <div className="flex items-center gap-1 font-mono">
                    <span className="font-black text-white">{m.elo}</span>
                    <span className={`text-[10px] font-bold ${m.eloChange > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {m.eloChange > 0 ? `↑ ${m.eloChange}` : `↓ ${Math.abs(m.eloChange)}`}
                    </span>
                  </div>
                </div>

                {/* Rating */}
                <div className="col-span-1">
                  <span className="inline-block rounded px-1.5 py-0.5 font-mono text-[11px] font-bold bg-zinc-800 text-white border-b-2 border-white">
                    {m?.rating != null && !isNaN(Number(m.rating)) ? Number(m.rating).toFixed(2) : "--"}
                  </span>
                </div>

                {/* K / D / A */}
                <div className="col-span-2 font-mono text-zinc-300">{m.kda}</div>

                {/* K/D */}
                <div className="col-span-1 font-mono text-zinc-300">{m?.kd != null && !isNaN(Number(m.kd)) ? Number(m.kd).toFixed(2) : "--"}</div>

                {/* ADR */}
                <div className="col-span-1 font-mono text-zinc-300">{m.adr}</div>

                {/* Map Emblem & Faceit Room Link */}
                <div className="col-span-1 flex items-center justify-end gap-2">
                  <FallbackImage src={mapThumb} fallbackSrc="/maps/de_dust2.png" alt={m.map || "Map"} width={16} height={16} className="h-4 w-4 rounded-sm object-cover shrink-0" />
                  <a
                    href={roomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open FACEIT Room for ${m.map}`}
                    className="group flex items-center gap-1 font-semibold text-zinc-300 transition-colors hover:text-[#FF5500]"
                  >
                    <span className="truncate max-w-[65px]">{m.map}</span>
                    <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100 shrink-0" />
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>
      </div>
    </div>
  );
}
