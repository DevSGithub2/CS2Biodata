import Link from "next/link";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { SteamAvatar } from "@/components/ui/SteamAvatar";
import type { ComparePlayer } from "@/types/compare";

// One player's header in the comparison: avatar, name, ban status, recent form and how many
// stats they come out ahead in.

interface ComparePlayerCardProps {
  player: ComparePlayer;
  label: "A" | "B";
  statsWon: number;
}

export function ComparePlayerCard({ player, label, statsWon }: ComparePlayerCardProps) {
  return (
    <section
      aria-label={`Player ${label}: ${player.name}`}
      className="flex-1 min-w-0 rounded-xl border border-white/[0.08] bg-[#070b12]/95 p-4 sm:p-5 flex flex-col items-center text-center gap-3"
    >
      <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Player {label}</span>
      {player.avatar ? (
        <SteamAvatar
          src={player.avatar}
          alt=""
          size={80}
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 border-white/[0.12] object-cover"
        />
      ) : (
        <div aria-hidden="true" className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border-2 border-white/[0.12] bg-[#0c1322]" />
      )}
      <Link
        href={`/player/${player.steamId64}`}
        className="max-w-full text-base sm:text-xl font-black text-white break-words hover:text-cyan-300 transition-colors"
      >
        {player.name}
      </Link>

      {player.isBanned ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Ban on record
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> No bans
        </span>
      )}

      <RecentForm results={player.recentForm} />

      <p className="text-xs text-gray-400">
        Ahead in <strong className="text-cyan-300 text-sm">{statsWon}</strong> {statsWon === 1 ? "stat" : "stats"}
      </p>
    </section>
  );
}

function RecentForm({ results }: { results: ComparePlayer["recentForm"] }) {
  if (results.length === 0) {
    return <p className="text-[11px] text-gray-500">No recent FACEIT matches</p>;
  }
  const wins = results.filter((result) => result === "W").length;
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] uppercase tracking-widest text-gray-500">Recent FACEIT form</span>
      {/* The letters are visual; screen readers get the summary instead. */}
      <span className="sr-only">
        {wins} wins and {results.length - wins} losses in the last {results.length} matches
      </span>
      <div aria-hidden="true" className="flex gap-1 font-mono text-xs font-black">
        {results.map((result, index) => (
          <span
            key={index}
            className={`w-6 h-6 flex items-center justify-center rounded ${
              result === "W" ? "bg-emerald-500/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
            }`}
          >
            {result}
          </span>
        ))}
      </div>
    </div>
  );
}
