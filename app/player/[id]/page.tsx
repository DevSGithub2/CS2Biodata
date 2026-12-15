"use client";

import React, { useEffect, useState, useCallback } from "react";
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

export default function PlayerDossierPage() {
  const params = useParams();
  const id = params.id as string;
  // The URL segment can be an encoded profile link; show it readable in messages.
  const displayQuery = safeDecode(id);

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<LoadError | null>(null);

  const fetchAudit = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/player/audit?query=${encodeURIComponent(id)}`);
      if (res.status === 404) {
        setError({ kind: "not_found" });
        return;
      }
      if (!res.ok) {
        setError({ kind: "failed", message: await readErrorMessage(res) });
        return;
      }

      const result = await res.json();
      setData(result);
      fetch(`/api/gc/player-rank?steamId64=${encodeURIComponent(result?.steam?.steamId64 || result?.steamId64 || id)}`)
        .then(r => r.json())
        .then(ranks => {
          if (ranks && !ranks.error) {
            setData((prev: any) => ({ ...prev, ...ranks }));
          }
        })
        .catch(() => {});
    } catch {
      // fetch() only throws when the request never completes (offline, DNS, CORS).
      setError({ kind: "failed", message: "Could not reach the server. Check your connection and try again." });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden font-mono flex flex-col justify-between">
      <TacticalGrid />
      <Navbar />

      {/* GC Utility Toolbar */}
      {data && <DossierToolbar data={data} onSyncComplete={fetchAudit} />}

      <div className="relative z-10 max-w-[1700px] w-full mx-auto px-6 sm:px-12 py-8 flex-1 space-y-6">
        {loading && <PlayerLoading query={displayQuery} />}

        {!loading && error?.kind === "not_found" && <PlayerNotFound query={displayQuery} />}

        {!loading && error?.kind === "failed" && (
          <PlayerLoadError message={error.message} onRetry={fetchAudit} />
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
