// Skill Groups tab: the player's FACEIT rank (level, Elo, progress) and the full level ladder.
// Every number comes from the player's live FACEIT profile; the ladder uses FACEIT's official Elo ranges.
import Image from "next/image";
import { getFaceitLevelProgress, getFaceitLevelRanges, getOfficialFaceitBadge } from "@/lib/cs2-assets";
import type { PlayerFaceitData } from "@/types/player";

const FACEIT_ORANGE = "#FF5500";

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">{label}</div>
      <div className="text-sm font-black text-white">{value}</div>
    </div>
  );
}

export function FaceitRankCard({ faceit }: { faceit: PlayerFaceitData }) {
  const elo = Number(faceit.elo ?? 0);
  const progress = getFaceitLevelProgress(elo);
  const badge = getOfficialFaceitBadge(progress.level);
  const { matches, wins, winRate } = faceit.lifetime ?? {};

  return (
    <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-5 space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
        <span className="text-xs font-black text-white tracking-widest uppercase">FACEIT rank</span>
        <span className="text-[10px] text-gray-500 uppercase tracking-wider">
          {faceit.nickname} {faceit.region ? `· ${faceit.region}` : ""}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <Image
          src={badge.badgePath}
          alt={`FACEIT level ${progress.level}`}
          width={56}
          height={56}
          className="w-14 h-14 object-contain drop-shadow-[0_2px_10px_rgba(255,85,0,0.35)]"
        />
        <div className="flex-1 min-w-0">
          <div className="text-2xl font-black text-white">
            {elo.toLocaleString()} <span className="text-xs font-bold" style={{ color: FACEIT_ORANGE }}>ELO</span>
          </div>
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: FACEIT_ORANGE }}>
            Level {progress.level}
          </div>
          <div className="h-1.5 mt-2 rounded-full bg-white/[0.08] overflow-hidden">
            <div className="h-full" style={{ width: `${progress.percent}%`, background: FACEIT_ORANGE }} />
          </div>
          <div className="mt-1 text-[10px] text-gray-400">
            {progress.pointsToNext !== null
              ? `${progress.pointsToNext} Elo to level ${progress.level + 1} (${progress.nextLevelElo})`
              : "Max level reached"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCell label="Matches" value={matches != null ? matches.toLocaleString() : "—"} />
        <StatCell label="Wins" value={wins != null ? wins.toLocaleString() : "—"} />
        <StatCell label="Win rate" value={winRate ? `${winRate}%` : "—"} />
      </div>

      <LevelLadder currentLevel={progress.level} />
    </div>
  );
}

// All 10 FACEIT levels with their Elo ranges; the player's level is highlighted.
function LevelLadder({ currentLevel }: { currentLevel: number }) {
  return (
    <div className="pt-3 border-t border-white/[0.08]">
      <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-2">Level ladder</div>
      <div className="grid grid-cols-5 gap-1.5">
        {getFaceitLevelRanges().map((range) => {
          const isCurrent = range.level === currentLevel;
          return (
            <div
              key={range.level}
              aria-current={isCurrent ? "true" : undefined}
              className={`rounded-md border px-1 py-1.5 text-center ${
                isCurrent ? "border-[#FF5500]/60 bg-[#FF5500]/10" : "border-white/[0.06] bg-white/[0.02] opacity-60"
              }`}
            >
              <Image
                src={getOfficialFaceitBadge(range.level).badgePath}
                alt=""
                width={24}
                height={24}
                className="w-6 h-6 mx-auto object-contain"
              />
              <div className="mt-1 text-[9px] text-gray-300">
                {range.maxElo !== null ? `${range.minElo}–${range.maxElo}` : `${range.minElo}+`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
