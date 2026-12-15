import React from "react";
import Image from "next/image";
import { getRankBadgePath } from "@/lib/cs2-assets";
import type { MapRankEntry } from "@/types/player";

// Every map shown in the table, even ones the player has no rank on yet.
const MAP_CATALOG = [
  { mapId: "de_mirage", name: "Mirage" },
  { mapId: "de_inferno", name: "Inferno" },
  { mapId: "de_dust2", name: "Dust II" },
  { mapId: "de_nuke", name: "Nuke" },
  { mapId: "de_anubis", name: "Anubis" },
  { mapId: "de_ancient", name: "Ancient" },
  { mapId: "de_vertigo", name: "Vertigo" },
  { mapId: "de_train", name: "Train" },
  { mapId: "de_overpass", name: "Overpass" },
  { mapId: "cs_office", name: "Office" },
  { mapId: "cs_italy", name: "Italy" },
  { mapId: "de_cache", name: "Cache" },
];

// Competitive rank per map. Data comes from the GC rank lookup; missing maps show "—".
export function CompetitiveMapsCard({ mapRanks }: { mapRanks: MapRankEntry[] }) {
  const mapRows = MAP_CATALOG.map((catalogItem) => {
    const found = mapRanks.find(
      (m) =>
        m.mapId?.toLowerCase() === catalogItem.mapId.toLowerCase() ||
        m.name?.toLowerCase() === catalogItem.name.toLowerCase()
    );
    return {
      mapId: catalogItem.mapId,
      name: catalogItem.name,
      wins: found?.wins ?? null,
      rankId: found?.rankId ?? null,
      bestRankId: found?.bestRankId ?? null,
    };
  });

  const totalCompWins = mapRows.reduce((acc, curr) => acc + (curr.wins || 0), 0);

  return (
  <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-5 space-y-3 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
    <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-black text-white tracking-widest uppercase">
          COMPETITIVE
        </span>
        <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-[10px] font-mono text-cyan-300 font-bold">
          {totalCompWins} WINS
        </span>
      </div>

      <div className="flex items-center gap-6 text-[10px] uppercase font-bold text-gray-500 tracking-wider pr-2">
        <span className="w-14 text-center">CURRENT</span>
        <span className="w-14 text-center">BEST</span>
      </div>
    </div>

    <div className="divide-y divide-white/[0.04]">
      {mapRows.map((m, idx) => {
        const curBadge = getRankBadgePath(m.rankId);
        const bestBadge = getRankBadgePath(m.bestRankId);

        return (
          <div
            key={idx}
            className="py-2 px-1.5 flex items-center justify-between hover:bg-white/[0.02] rounded transition-colors"
          >
            <div className="flex items-center gap-3 min-w-[140px]">
              <div className="relative w-6 h-6 rounded overflow-hidden shrink-0 border border-white/[0.08] bg-black/40">
                <Image
                  src={`/maps/${m.mapId}.png`}
                  alt={m.name}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <span className="text-xs font-bold text-gray-200">
                {m.name}
              </span>
            </div>

            <div className="text-center font-mono text-xs text-gray-400 w-16">
              {m.wins !== null ? m.wins : "—"}
            </div>

            <div className="flex items-center gap-6">
              <div className="relative w-14 h-6 flex items-center justify-center">
                {curBadge ? (
                  <Image
                    src={curBadge}
                    alt="Current Rank"
                    fill
                    className="object-contain drop-shadow"
                    unoptimized
                  />
                ) : (
                  <span className="text-[10px] text-gray-500 font-bold">
                    —
                  </span>
                )}
              </div>

              <div className="relative w-14 h-6 flex items-center justify-center">
                {bestBadge ? (
                  <Image
                    src={bestBadge}
                    alt="Best Rank"
                    fill
                    className="object-contain drop-shadow"
                    unoptimized
                  />
                ) : (
                  <span className="text-[10px] text-gray-500 font-bold">
                    —
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
  );
}
