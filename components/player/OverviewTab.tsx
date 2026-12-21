"use client";

// Overview tab: a trust score worked out from the player's Steam bans, plus the player's
// FACEIT profile stats via /api/player/stats.
import { useEffect, useState } from "react";
import { Info, ShieldAlert, ShieldCheck } from "lucide-react";
import type { CombatStats, PlayerPageData } from "@/types/player";
import { fetchApi } from "@/lib/fetchApi";
import { OverviewFaceitCard } from "@/components/player/OverviewFaceitCard";

// Simple, explainable score: start at 100 and subtract for each kind of ban.
function calculateTrust(data: PlayerPageData) {
  const bans = data.steam?.bans || data.bans || {};
  const isVacBanned = Boolean(bans.vacBanned || (bans.numberOfVacBans ?? 0) > 0);
  const isCommunityBanned = Boolean(bans.communityBanned);
  const economyBan = bans.economyBan || "none";

  let percentage = 100;
  if (isVacBanned) percentage -= 60;
  if (isCommunityBanned) percentage -= 30;
  if (economyBan !== "none") percentage -= 15;
  percentage = Math.max(percentage, 0);

  const label =
    percentage >= 90 ? "EXCELLENT RATING" :
    percentage >= 70 ? "GOOD STANDING" :
    percentage >= 40 ? "SUSPECT RECORD" : "UNTRUSTED / BANNED";

  const color =
    percentage >= 80 ? "text-emerald-400" :
    percentage >= 50 ? "text-amber-400" : "text-rose-400";

  return { percentage, label, color, isVacBanned, isCommunityBanned, economyBan, numVacBans: bans.numberOfVacBans ?? 0 };
}

type StatsState = { status: "loading" } | { status: "ready"; stats: CombatStats } | { status: "error" };

function TrustRow({ label, value, isBad, valueClass }: { label: string; value: string | number; isBad?: boolean; valueClass?: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-400 text-[11px]">• {label}</span>
      <span className={`font-bold ${valueClass ?? (isBad ? "text-rose-400" : "text-emerald-400")}`}>{value}</span>
    </div>
  );
}

export function OverviewTab({ data, steamId64 }: { data: PlayerPageData; steamId64: string }) {
  const [statsState, setStatsState] = useState<StatsState>({ status: "loading" });

  useEffect(() => {
    if (!steamId64) return;
    fetchApi<CombatStats>(`/api/player/stats?steamId64=${steamId64}`)
      .then((stats) => setStatsState({ status: "ready", stats }))
      .catch(() => setStatsState({ status: "error" }));
  }, [steamId64]);

  const trust = calculateTrust(data);
  const faceit = statsState.status === "ready" ? statsState.stats.faceit : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-3 rounded-lg bg-[#070b12]/95 border border-white/[0.08] p-5 flex flex-col justify-between shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
              TRUST SCORE <Info className="w-3 h-3 text-gray-500" />
            </span>
            {trust.isVacBanned ? (
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            )}
          </div>

          <div className="my-6 text-center">
            <div className={`text-6xl font-black ${trust.color} tracking-tight drop-shadow-[0_0_20px_rgba(16,185,129,0.3)]`}>
              {trust.percentage}<span className="text-3xl">%</span>
            </div>
            <span
              className={`inline-block mt-2 px-3 py-0.5 rounded border text-[10px] font-bold uppercase tracking-widest ${
                trust.isVacBanned
                  ? "bg-rose-950/80 border-rose-500/40 text-rose-300"
                  : "bg-emerald-950/80 border-emerald-500/40 text-emerald-300"
              }`}
            >
              {trust.label}
            </span>
          </div>

          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden mb-6">
            <div
              className={`h-full ${trust.isVacBanned ? "bg-rose-500" : "bg-gradient-to-r from-emerald-500 to-cyan-400"}`}
              style={{ width: `${trust.percentage}%` }}
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.06] text-xs">
            <TrustRow label="VAC Violations" value={trust.numVacBans} isBad={trust.numVacBans > 0} />
            <TrustRow label="Community Lock" value={trust.isCommunityBanned ? "RESTRICTED" : "CLEAN"} isBad={trust.isCommunityBanned} />
            <TrustRow
              label="Economy Status"
              value={trust.economyBan}
              valueClass={`uppercase ${trust.economyBan !== "none" ? "text-rose-400" : "text-emerald-400"}`}
            />
            <TrustRow
              label="Profile Visibility"
              value={data.steam?.isPublic ? "PUBLIC" : "PRIVATE"}
              valueClass="text-cyan-400 uppercase"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-9 space-y-6">
        <OverviewFaceitCard faceit={faceit} loading={statsState.status === "loading"} />
      </div>
    </div>
  );
}
