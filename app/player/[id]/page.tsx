"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/home/Navbar";
import { TacticalGrid } from "@/components/ui/TacticalGrid";
import { Footer } from "@/components/home/Footer";
import { DossierToolbar } from "@/components/player/DossierToolbar";
import { DossierHero } from "@/components/player/DossierHero";
import { DossierTabs } from "@/components/player/DossierTabs";
import { ValveAuthBanner } from "@/components/player/ValveAuthBanner";
import {
  PlayerLoading,
  PlayerNotFound,
  PlayerLoadError,
  PrivateProfileNotice,
} from "@/components/player/PlayerPageStates";
import type { PlayerPageData } from "@/types/player";
import { fetchApi } from "@/lib/fetchApi";

type LoadError = { kind: "not_found" } | { kind: "failed"; message: string };

const GENERIC_LOAD_ERROR = "Something went wrong while loading this player. Please try again.";

// The API returns { error: { message } }; fall back to a generic message if the body isn't JSON
// (for example an HTML error page from the host).
async function readErrorMessage(res: Response): Promise<string> {
  const body = await res.json().catch(() => null);
  const message = body?.error?.message ?? body?.error;
  return typeof message === "string" && message ? message : GENERIC_LOAD_ERROR;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

type LoadResult = { data: PlayerPageData | null; error: LoadError | null };

async function loadPlayer(id: string): Promise<LoadResult> {
  try {
    const res = await fetch(`/api/player/audit?query=${encodeURIComponent(id)}`);
    if (res.status === 404) return { data: null, error: { kind: "not_found" } };
    if (!res.ok) return { data: null, error: { kind: "failed", message: await readErrorMessage(res) } };
    return { data: await res.json(), error: null };
  } catch {
    // fetch() only throws when the request never completes (offline, DNS, CORS).
    return { data: null, error: { kind: "failed", message: "Could not reach the server. Check your connection and try again." } };
  }
}

export default function PlayerDossierPage() {
  const params = useParams();
  const id = params.id as string;
  // The URL segment can be an encoded profile link; show it readable in messages.
  const displayQuery = safeDecode(id);

  // Bumped by "Try again" to load the player again.
  const [reloadCount, setReloadCount] = useState(0);
  const requestKey = `${id}:${reloadCount}`;
  // The last finished load. It is "loading" while that result belongs to an older request,
  // so no state has to be set synchronously when a new load starts.
  const [result, setResult] = useState<(LoadResult & { key: string }) | null>(null);
  const loading = result?.key !== requestKey;
  const data = result?.data ?? null;
  const error = result?.error ?? null;

  const reload = () => setReloadCount((count) => count + 1);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    loadPlayer(id).then((loaded) => {
      // Ignore answers for a player the user has already navigated away from.
      if (cancelled) return;
      setResult({ ...loaded, key: requestKey });
      if (!loaded.data) return;

      const steamId64 = loaded.data.steam?.steamId64 || loaded.data.steamId64 || id;
      fetchApi<Partial<PlayerPageData>>(`/api/gc/player-rank?steamId64=${encodeURIComponent(steamId64)}`)
        .then((ranks) => {
          if (cancelled) return;
          setResult((prev) => (prev && prev.key === requestKey && prev.data ? { ...prev, data: { ...prev.data, ...ranks } } : prev));
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, [id, requestKey]);

  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden font-mono flex flex-col justify-between">
      <TacticalGrid />
      <Navbar />

      {/* GC Utility Toolbar */}
      {data && <DossierToolbar data={data} />}

      <div className="relative z-10 max-w-[1700px] w-full mx-auto px-6 sm:px-12 py-8 flex-1 space-y-6">
        {loading && <PlayerLoading query={displayQuery} />}

        {!loading && error?.kind === "not_found" && <PlayerNotFound query={displayQuery} />}

        {!loading && error?.kind === "failed" && (
          <PlayerLoadError message={error.message} onRetry={reload} />
        )}

        {!loading && !error && data && (
          <>
            {/* Primary Hero Header */}
            <DossierHero data={data} />

            {data?.steam?.isPublic === false && <PrivateProfileNotice />}

            {/* Valve Match Auth & Sync Banner */}
            {/* The resolved SteamID64, not the URL text (which may be a vanity name or link) */}
            <ValveAuthBanner currentProfileSteamId={data?.steam?.steamId64 || data?.steamId64} />

            {/* Complete 6-Tab Modular Sub-System */}
            <DossierTabs data={data} />
          </>
        )}
      </div>

      <Footer />
      </main>
  );
}
