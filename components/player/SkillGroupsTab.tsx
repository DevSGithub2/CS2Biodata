"use client";

// Skill Groups tab: FACEIT rank and per-map competitive wins, loaded live from /api/faceit
// for whichever player is open, so every profile gets its own numbers.
import React, { useEffect, useState } from "react";
import { FaceitRankCard } from "./FaceitRankCard";
import { CompetitiveMapsCard } from "./CompetitiveMapsCard";
import { ApiRequestError, fetchApi } from "@/lib/fetchApi";
import type { PlayerFaceitData } from "@/types/player";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; faceit: PlayerFaceitData }
  | { status: "no-account" }
  | { status: "error" };

function Message({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-10 text-center text-xs text-gray-400 font-mono">
      {text}
    </div>
  );
}

export function SkillGroupsTab({ steamId64 }: { steamId64: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!steamId64) return;
    let cancelled = false;
    fetchApi<PlayerFaceitData>(`/api/faceit?steamId=${steamId64}`)
      .then((faceit) => !cancelled && setState({ status: "ready", faceit }))
      .catch((err) => {
        if (cancelled) return;
        // 404 means the player simply has no FACEIT CS2 account.
        const noAccount = err instanceof ApiRequestError && err.status === 404;
        if (!noAccount) console.error("Failed to load FACEIT ranks", err);
        setState({ status: noAccount ? "no-account" : "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [steamId64]);

  if (!steamId64 || state.status === "no-account") {
    return <Message text="This player has no FACEIT CS2 profile, so there is no FACEIT rank to show." />;
  }
  if (state.status === "error") return <Message text="Could not load FACEIT data. Please try again later." />;
  if (state.status === "loading") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" aria-busy="true" aria-label="Loading FACEIT ranks">
        <div className="lg:col-span-5 h-80 rounded-xl bg-white/[0.03] animate-pulse" />
        <div className="lg:col-span-7 h-80 rounded-xl bg-white/[0.03] animate-pulse" />
      </div>
    );
  }

  const { faceit } = state;
  return (
    <div className="w-full max-w-[1550px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 font-mono select-none">
      <div className="lg:col-span-5">
        <FaceitRankCard faceit={faceit} />
      </div>
      <div className="lg:col-span-7">
        <CompetitiveMapsCard maps={faceit.maps ?? []} totalWins={faceit.lifetime?.wins ?? null} />
      </div>
    </div>
  );
}
