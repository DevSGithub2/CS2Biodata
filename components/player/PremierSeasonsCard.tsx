"use client";

import React, { useState } from "react";
import { PremierRatingBanner } from "./PremierRatingBanner";
import type { PremierSeasonHistoryItem } from "@/types/player";

export interface ActiveSeasonSummary {
  season: string;
  timeAgo: string;
  wins: number | string;
  currentRating: number | null;
  bestRating: number | null;
}

// Current Premier season (wins, current and best rating) with an expandable list of past seasons.
export function PremierSeasonsCard({
  activeSeason,
  historicSeasons,
}: {
  activeSeason: ActiveSeasonSummary;
  historicSeasons: PremierSeasonHistoryItem[];
}) {
  const [showAllSeasons, setShowAllSeasons] = useState(false);

  return (
  <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-5 space-y-5 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
    <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
      <div className="flex items-center gap-2">
        <span className="font-black text-white tracking-widest uppercase text-sm">
          PREMIER
        </span>
        <span className="text-xs text-gray-400">{activeSeason.season}</span>
        <span aria-hidden="true" className="text-gray-600">•</span>
        <span className="text-[11px] text-cyan-400/80">{activeSeason.timeAgo}</span>
      </div>
      {historicSeasons.length > 0 && (
        <button
          onClick={() => setShowAllSeasons(!showAllSeasons)}
          className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 uppercase tracking-wider transition-colors"
        >
          {showAllSeasons ? "LESS" : "MORE"}
        </button>
      )}
    </div>

    <div className="grid grid-cols-3 gap-4 items-center">
      <div>
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
          WINS
        </div>
        <div className="text-3xl font-black text-white mt-1">
          {activeSeason.wins !== null ? activeSeason.wins : "0"}
        </div>
      </div>

      <div>
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          CURRENT
        </div>
        <PremierRatingBanner rating={activeSeason.currentRating} size="md" />
      </div>

      <div>
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
          BEST
        </div>
        <PremierRatingBanner rating={activeSeason.bestRating} size="md" />
      </div>
    </div>

    {showAllSeasons && (
      <div className="pt-3 border-t border-white/[0.06] space-y-2">
        <div className="grid grid-cols-12 text-[10px] uppercase font-bold text-gray-500 tracking-wider px-1">
          <div className="col-span-4">SEASON</div>
          <div className="col-span-2 text-center">WINS</div>
          <div className="col-span-3 text-center">CURRENT</div>
          <div className="col-span-3 text-center">BEST</div>
        </div>

        {historicSeasons.length === 0 ? (
          <div className="text-center py-3 text-xs text-gray-500">
            No historical seasons on record.
          </div>
        ) : (
          historicSeasons.map((s, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 items-center py-1.5 px-1 rounded hover:bg-white/[0.02]"
            >
              <div className="col-span-4 text-xs font-bold text-gray-300">
                {s.season}{" "}
                {s.year && (
                  <span className="text-[10px] text-gray-500">{s.year}</span>
                )}
              </div>
              <div className="col-span-2 text-center text-xs font-mono text-gray-400">
                {s.wins ?? "—"}
              </div>
              <div className="col-span-3 text-center">
                <PremierRatingBanner rating={s.currentRating} size="sm" />
              </div>
              <div className="col-span-3 text-center">
                <PremierRatingBanner rating={s.bestRating} size="sm" />
              </div>
            </div>
          ))
        )}
      </div>
    )}
  </div>
  );
}
