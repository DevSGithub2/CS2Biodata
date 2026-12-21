"use client";

import React, { useMemo, useEffect, useState } from "react";
import { getFaceitLevelFromElo } from "@/lib/cs2-assets";
import type { FaceitTabMatch, PlayerFaceitData, PlayerPageData } from "@/types/player";
import { FaceitProfileHeader } from "./FaceitProfileHeader";
import { FaceitStatsOverview } from "./FaceitStatsOverview";
import { FaceitMatchTable } from "./FaceitMatchTable";
import { FaceitMapStats } from "./FaceitMapStats";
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
  const skillLevel = activeFaceit?.skillLevel ?? activeFaceit?.skill_level ?? null;
  const region = activeFaceit?.region ?? "--";
  const lifetime = activeFaceit?.lifetime || {};
  const nickname = activeFaceit?.nickname ?? data?.steam?.personaname ?? "CS2 Operative";
  const avatar = activeFaceit?.avatar || data?.steam?.avatarfull || "";
  // Memoised so the hooks below don't see a new empty array on every render.
  const matches = useMemo<FaceitTabMatch[]>(() => faceitData?.matches || [], [faceitData]);
  const faceitProfileUrl = `https://www.faceit.com/en/players/${nickname}`;

  // null when FACEIT gave neither Elo nor level: the badge is hidden instead of showing level 1.
  const resolvedLevel = elo ? getFaceitLevelFromElo(Number(elo)) : skillLevel ? Number(skillLevel) : null;

  // Empty when there are no matches (shown as "—"), never an invented W/L streak.
  const recentForm = useMemo(
    () => matches.slice(0, 5).map((m) => (m.isWin || m.result === "W" ? "W" : "L")),
    [matches]
  );

  if (!loading && !activeFaceit?.registered && elo == null) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-8 text-center font-mono">
        <p className="text-sm font-bold text-white">No FACEIT profile found</p>
        <p className="mt-2 text-xs text-zinc-400">
          This Steam account isn&apos;t linked to a FACEIT CS2 profile, so there are no FACEIT stats to show.
        </p>
      </div>
    );
  }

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
        recentForm={recentForm}
      />
      <FaceitMapStats maps={faceitData?.maps ?? []} />
      <FaceitMatchTable loading={loading} matches={matches} nickname={nickname} />
    </div>
  );
}

export default FaceitTab;
