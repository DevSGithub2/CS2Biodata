import React from "react";
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import { getMapThumbnail } from "@/lib/cs2-assets";
import { formatMatchDayAndTime } from "@/lib/formatDate";
import type { FaceitTabMatch } from "@/types/player";

interface FaceitMatchTableProps {
  loading: boolean;
  matches: FaceitTabMatch[];
  nickname: string;
}

// Recent FACEIT matches, one row each, with a link to the FACEIT match room.
// FACEIT's public API gives no Elo per match, so the table shows headshot % instead of a
// made-up Elo change. Scores are from the player's side (own rounds first).

function MultiKills({ match }: { match: FaceitTabMatch }) {
  const mk = match.multiKills;
  if (!mk) return null;
  const items = [
    { count: mk.penta, label: "ACE", style: "text-amber-300 border-amber-500/40 bg-amber-950/40" },
    { count: mk.quadro, label: "4K", style: "text-orange-300 border-orange-500/40 bg-orange-950/40" },
    { count: mk.triple, label: "3K", style: "text-zinc-300 border-white/15 bg-white/[0.04]" },
  ].filter((item) => item.count > 0);
  return (
    <div className="flex items-center gap-1">
      {items.map((item) => (
        <span key={item.label} className={`rounded border px-1 text-[9px] font-black ${item.style}`}>
          {item.count > 1 ? `${item.count}×` : ""}
          {item.label}
        </span>
      ))}
    </div>
  );
}

function kdColor(kd: number | undefined): string {
  if (kd === undefined) return "text-zinc-300";
  return kd >= 1 ? "text-emerald-400" : "text-rose-400";
}
export function FaceitMatchTable({ loading, matches, nickname }: FaceitMatchTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0e1014] shadow-2xl">
      {/* min width keeps the 12-column table readable; on phones it scrolls sideways */}
      <div className="min-w-[720px]">
      <div className="grid grid-cols-12 items-center gap-2 border-b border-white/[0.08] bg-black/60 px-4 py-3 text-[11px] font-black uppercase tracking-wider text-zinc-400">
        <div className="col-span-2">Date</div>
        <div className="col-span-2">Map / Room</div>
        <div className="col-span-1">Score</div>
        <div className="col-span-2">K / D / A</div>
        <div className="col-span-1">K/D</div>
        <div className="col-span-1" title="Kills per round">K/R</div>
        <div className="col-span-1">ADR</div>
        <div className="col-span-1">HS %</div>
        <div className="col-span-1 text-right">Highlights</div>
      </div>

      <div className="max-h-[620px] overflow-y-auto divide-y divide-white/[0.04]">
        {loading ? (
          <div className="py-16 px-4 text-left lg:text-center text-xs text-zinc-500 font-mono">Loading real-time FACEIT data...</div>
        ) : matches.length === 0 ? (
          <div className="py-16 px-4 text-left lg:text-center text-xs text-zinc-500 font-mono">No recent match history found.</div>
        ) : (
          matches.map((m) => {
            const playedAt = formatMatchDayAndTime(m.finishedAt);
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
                  <span className="font-bold text-white">{playedAt?.day ?? "—"}</span>
                  <span className="text-[10px] text-zinc-500">{playedAt?.time ?? ""}</span>
                </div>

                {/* Map & FACEIT room link */}
                <div className="col-span-2 flex items-center gap-2 min-w-0">
                  {mapThumb ? (
                    <Image src={mapThumb} alt="" width={20} height={20} className="h-5 w-5 rounded-sm object-cover shrink-0" />
                  ) : (
                    <span aria-hidden="true" className="h-5 w-5 rounded-sm bg-white/10 shrink-0" />
                  )}
                  <a
                    href={roomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open the FACEIT room for this ${m.map} match`}
                    className="group flex min-w-0 items-center gap-1 font-semibold text-zinc-200 transition-colors hover:text-[#FF5500]"
                  >
                    <span className="truncate">{m.map}</span>
                    <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100 shrink-0" />
                  </a>
                </div>

                {/* Result & score (own rounds first) */}
                <div className="col-span-1 flex items-center gap-1.5">
                  <span className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-black uppercase ${
                    m.isWin ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                  }`}>
                    {m.isWin ? "W" : "L"}
                  </span>
                  <span className="font-black tracking-tight text-white font-mono whitespace-nowrap">{m.score ?? "—"}</span>
                </div>

                <div className="col-span-2 font-mono text-zinc-300">{m.kda}</div>
                <div className={`col-span-1 font-mono font-bold ${kdColor(m.kd)}`}>{m.kd != null ? m.kd.toFixed(2) : "—"}</div>
                <div className="col-span-1 font-mono text-zinc-300">{m.krRatio != null ? m.krRatio.toFixed(2) : "—"}</div>
                <div className="col-span-1 font-mono text-zinc-300">{m.adr != null ? m.adr.toFixed(1) : "—"}</div>
                <div className="col-span-1 font-mono text-zinc-300">{m.hsPercent != null ? `${m.hsPercent}%` : "—"}</div>

                {/* MVPs and multi-kill rounds */}
                <div className="col-span-1 flex flex-col items-end gap-0.5">
                  {m.mvps != null && m.mvps > 0 && <span className="text-[10px] font-mono text-amber-300">★ {m.mvps} MVP</span>}
                  <MultiKills match={m} />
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
