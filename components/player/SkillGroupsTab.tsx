"use client";

import React from "react";
import { PremierSeasonsCard, type ActiveSeasonSummary } from "./PremierSeasonsCard";
import { FaceitLevelCard } from "./FaceitLevelCard";
import { CompetitiveMapsCard } from "./CompetitiveMapsCard";
import { WingmanCsgoCard } from "./WingmanCsgoCard";
import type { MapRankEntry, PlayerPageData, PremierSeasonHistoryItem } from "@/types/player";

interface SkillGroupsTabProps {
  data?: PlayerPageData;
}

export function SkillGroupsTab({ data }: SkillGroupsTabProps) {
  // Premier rating can arrive under several field names depending on the data source.
  const premier = data?.premier || {};
  const resolvedRating = Number(
    premier.activeSeason?.rating ??
    premier.rating ??
    premier.score ??
    data?.premierRating ??
    data?.premier_rank ??
    0
  );

  const resolvedWins = Number(
    premier.activeSeason?.wins ??
    premier.wins ??
    data?.premierWins ??
    data?.wins ??
    0
  );

  const activeSeason: ActiveSeasonSummary = {
    season: premier.activeSeason?.name || "Premier Season",
    timeAgo: premier.activeSeason?.lastUpdated || "Live",
    wins: resolvedWins > 0 ? resolvedWins : (resolvedRating > 0 ? "10+" : 0),
    currentRating: resolvedRating > 0 ? resolvedRating : null,
    bestRating: premier.activeSeason?.bestRating || (resolvedRating > 0 ? resolvedRating : null),
  };

  const historicSeasons: PremierSeasonHistoryItem[] = Array.isArray(premier.seasons)
    ? premier.seasons
    : [];

  const mapRanks: MapRankEntry[] = Array.isArray(data?.mapRanks) ? data.mapRanks : [];

  return (
    <div className="w-full max-w-[1550px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 font-mono select-none">
      {/* Left column: Premier ratings and FACEIT */}
      <div className="lg:col-span-5 space-y-4">
        <PremierSeasonsCard activeSeason={activeSeason} historicSeasons={historicSeasons} />
        <FaceitLevelCard faceit={data?.faceit || {}} />
      </div>

      {/* Right column: competitive maps, Wingman and CS:GO */}
      <div className="lg:col-span-7 space-y-4">
        <CompetitiveMapsCard mapRanks={mapRanks} />
        <WingmanCsgoCard wingman={data?.wingman || {}} csgo={data?.csgo || {}} />
      </div>
    </div>
  );
}
