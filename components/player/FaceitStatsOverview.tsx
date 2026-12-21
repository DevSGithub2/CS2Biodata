import React from "react";
import { FaceitSkillBadge } from "@/components/ui/FaceitSkillBadge";
import { formatFullDate } from "@/lib/formatDate";
import { countryFlag } from "@/lib/countryFlag";
import { getFaceitLevelProgress } from "@/lib/cs2-assets";
import type { FaceitTabMatch, PlayerFaceitData } from "@/types/player";

interface FaceitStatsOverviewProps {
  activeFaceit: PlayerFaceitData | null | undefined;
  elo: PlayerFaceitData["elo"] | null;
  resolvedLevel: number | null;
  lifetime: NonNullable<PlayerFaceitData["lifetime"]>;
  matches: FaceitTabMatch[];
  recentForm: string[];
}

// Middle card of the FACEIT tab: registration, Elo progress to the next level, lifetime stats
// and recent W/L form. Every value is real FACEIT data; anything FACEIT didn't send is "—".
const MISSING = "—";

// "54" -> "54%", or "—" when there is no value.
function percent(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === "" ? MISSING : `${value}%`;
}

function show(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === "" ? MISSING : String(value);
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div title={hint}>
      <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">{label}</div>
      <div className="text-base font-black text-white font-mono mt-0.5">{value}</div>
    </div>
  );
}

function EloProgress({ elo }: { elo: number }) {
  const progress = getFaceitLevelProgress(elo);
  return (
    <div className="mt-2 w-full max-w-[220px]">
      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
        <div className="h-full rounded-full bg-[#FF5500]" style={{ width: `${progress.percent}%` }} />
      </div>
      <div className="mt-1 text-[10px] font-mono text-zinc-500">
        {progress.pointsToNext === null
          ? "Max level reached"
          : `${progress.pointsToNext} Elo to level ${progress.level + 1} (${progress.nextLevelElo})`}
      </div>
    </div>
  );
}

export function FaceitStatsOverview({
  activeFaceit,
  elo,
  resolvedLevel,
  lifetime,
  matches,
  recentForm,
}: FaceitStatsOverviewProps) {
  const eloNumber = elo != null && Number.isFinite(Number(elo)) ? Number(elo) : null;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-5 shadow-2xl backdrop-blur-md">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        {/* LEFT: Elo, level progress, registration and country */}
        <div className="shrink-0 space-y-3 lg:pr-6 lg:border-r lg:border-white/[0.06]">
          <div>
            <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">ELO</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-2xl font-black text-white font-mono">{eloNumber?.toLocaleString() ?? MISSING}</span>
              {resolvedLevel ? <FaceitSkillBadge level={resolvedLevel} size={22} /> : null}
            </div>
            {eloNumber !== null && <EloProgress elo={eloNumber} />}
          </div>
          <div className="flex gap-6">
            <div>
              <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">REGISTERED</div>
              <div className="text-xs font-black text-white font-mono mt-0.5">
                {formatFullDate(activeFaceit?.activated_at) ?? MISSING}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">COUNTRY</div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-white font-mono mt-0.5">
                <span aria-hidden="true">{countryFlag(activeFaceit?.country) ?? ""}</span>
                <span>{activeFaceit?.country ? activeFaceit.country.toUpperCase() : MISSING}</span>
              </div>
            </div>
          </div>
        </div>

        {/* MIDDLE: lifetime CS2 stats */}
        <div className="flex-1 space-y-3">
          <div className="text-[10px] font-bold tracking-widest text-zinc-500 font-mono uppercase border-b border-white/[0.06] pb-1.5">
            CS2 lifetime on FACEIT
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-3 gap-x-4">
            <Stat label="MATCHES" value={show(lifetime?.matches)} />
            <Stat label="WINS" value={show(lifetime?.wins)} />
            <Stat label="WINRATE" value={percent(lifetime?.winRate)} />
            <Stat label="K/D" value={show(lifetime?.kdRatio)} />
            <Stat label="HS%" value={percent(lifetime?.headshots)} />
            <Stat label="ADR" value={show(lifetime?.adr)} />
            <Stat label="UDR" value={show(lifetime?.utilityDamagePerRound)} hint="Utility damage per round" />
            <Stat
              label="CLUTCH 1V1/2"
              value={`${percent(lifetime?.clutch1v1Percent)} / ${percent(lifetime?.clutch1v2Percent)}`}
            />
            <Stat label="ENTRY SUCCESS" value={percent(lifetime?.entrySuccessPercent)} hint="Opening duels won" />
            <Stat label="FLASH SUCCESS" value={percent(lifetime?.flashSuccessPercent)} hint="Flashes that blinded an enemy" />
          </div>
        </div>

        {/* RIGHT: form, streaks and last match */}
        <div className="shrink-0 space-y-3 lg:pl-6 lg:border-l lg:border-white/[0.06]">
          <div>
            <div className="text-[10px] font-bold tracking-widest text-zinc-400 font-mono uppercase">RECENT</div>
            <div className="flex items-center gap-2 mt-1 font-mono font-black text-sm">
              {recentForm.length === 0 ? <span className="text-zinc-500">{MISSING}</span> : null}
              {recentForm.map((res: string, idx: number) => (
                <span key={idx} className={res === "W" ? "text-emerald-400" : "text-rose-400"}>
                  {res}
                </span>
              ))}
            </div>
          </div>
          <div className="flex gap-6">
            <Stat label="STREAK" value={show(lifetime?.currentWinStreak)} hint="Current win streak" />
            <Stat label="BEST" value={show(lifetime?.longestWinStreak)} hint="Longest win streak" />
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-wider text-zinc-400 font-mono uppercase">LAST MATCH</div>
            <div className="text-xs font-bold text-white font-mono mt-0.5">{formatFullDate(matches[0]?.finishedAt) ?? MISSING}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
