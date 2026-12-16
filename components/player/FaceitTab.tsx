"use client";

import React, { useMemo, useEffect, useState } from "react";
import { getFaceitLevelFromElo } from "@/lib/cs2-assets";
import type { FaceitTabMatch, PlayerFaceitData, PlayerPageData } from "@/types/player";
import { FaceitProfileHeader } from "./FaceitProfileHeader";
import { FaceitStatsOverview } from "./FaceitStatsOverview";
import { FaceitMatchTable } from "./FaceitMatchTable";
import { ApiRequestError, fetchApi } from "@/lib/fetchApi";

interface FaceitTabProps {
  data?: PlayerPageData;
}

export function FaceitTab({ data }: FaceitTabProps) {
  const [faceitData, setFaceitData] = useState<PlayerFaceitData | null>(null);
  const [loading, setLoading] = useState(true);

  const targetSteamId = data?.steamId64 || data?.player?.steamId || data?.steam?.steamid;

  useEffect(() => {
    async function loadData() {
      if (!targetSteamId) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setFaceitData(await fetchApi<PlayerFaceitData>(`/api/faceit?steamId=${targetSteamId}`));
      } catch (err) {
        // A 404 (no FACEIT account) is normal; only log real failures.
        if (!(err instanceof ApiRequestError && err.status === 404)) {
          console.error("Failed to load FACEIT data", err);
        }
        setFaceitData(null);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [targetSteamId]);

  const activeFaceit = faceitData || data?.faceit;
  const elo = activeFaceit?.elo ?? activeFaceit?.faceit_elo ?? null;
  const skillLevel = activeFaceit?.skillLevel ?? activeFaceit?.skill_level ?? 1;
  const region = activeFaceit?.region ?? "--";
  const lifetime = activeFaceit?.lifetime || {};
  const nickname = activeFaceit?.nickname ?? data?.steam?.personaname ?? "CS2 Operative";
  const avatar = activeFaceit?.avatar || data?.steam?.avatarfull || "";
  // Memoised so the hooks below don't see a new empty array on every render.
  const matches = useMemo<FaceitTabMatch[]>(() => faceitData?.matches || [], [faceitData]);
  const faceitProfileUrl = `https://www.faceit.com/en/players/${nickname}`;

  const resolvedLevel = elo ? getFaceitLevelFromElo(Number(elo)) : (Number(skillLevel) || 1);

  const peakElo = useMemo(() => {
    if (!matches || matches.length === 0) return Number(elo || 1558);
    const maxMatchElo = Math.max(...matches.map((m) => Number(m.elo || m.playerElo || 0)));
    return Math.max(Number(elo || 0), maxMatchElo);
  }, [matches, elo]);

  const recentForm = useMemo(() => {
    if (!matches || matches.length === 0) return ["W", "L", "W", "W", "L"];
    return matches.slice(0, 5).map((m) => (m.isWin || m.result === "W" ? "W" : "L"));
  }, [matches]);

  return (
    <div className="space-y-4 font-sans text-[#E5E7EB]">
      <FaceitProfileHeader
        avatar={avatar}
        nickname={nickname}
        region={region}
        elo={elo}
        resolvedLevel={resolvedLevel}
        faceitData={faceitData}
        faceitProfileUrl={faceitProfileUrl}
      />
      <FaceitStatsOverview
        activeFaceit={activeFaceit}
        elo={elo}
        resolvedLevel={resolvedLevel}
        lifetime={lifetime}
        matches={matches}
        peakElo={peakElo}
        recentForm={recentForm}
      />
      <FaceitMatchTable loading={loading} matches={matches} skillLevel={skillLevel} nickname={nickname} />
    </div>
  );
}

export default FaceitTab;
