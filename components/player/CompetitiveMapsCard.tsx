// Skill Groups tab: wins per map from the player's FACEIT lifetime stats.
// The map list comes from FACEIT itself, so new maps appear without code changes.
import Image from "next/image";
import type { FaceitMapStats } from "@/lib/services/faceit";
import { winRateColor } from "./FaceitMapStats";

interface CompetitiveMapsCardProps {
  maps: FaceitMapStats[];
  // FACEIT lifetime wins (all maps), shown in the header.
  totalWins: number | null;
}

export function CompetitiveMapsCard({ maps, totalWins }: CompetitiveMapsCardProps) {
  // Most wins first; ties keep FACEIT's "most played" order.
  const rows = [...maps].sort((a, b) => (b.wins ?? 0) - (a.wins ?? 0));

  return (
    <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-5 space-y-3 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-black text-white tracking-widest uppercase">Competitive wins</span>
          {totalWins !== null && (
            <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-[10px] font-mono text-cyan-300 font-bold">
              {totalWins.toLocaleString()} WINS
            </span>
          )}
        </div>
        <span className="text-[10px] text-gray-500 uppercase tracking-wider">FACEIT lifetime</span>
      </div>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-gray-500">No FACEIT map stats yet.</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-gray-500">
              <th className="py-1.5 text-left font-bold">Map</th>
              <th className="py-1.5 text-right font-bold">Wins</th>
              <th className="py-1.5 text-right font-bold">Losses</th>
              <th className="py-1.5 text-right font-bold hidden sm:table-cell">Played</th>
              <th className="py-1.5 pl-4 text-left font-bold w-[35%]">Win rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {rows.map((map) => (
              <tr key={map.map} className="hover:bg-white/[0.02]">
                <td className="py-2">
                  <div className="flex items-center gap-3">
                    <div className="relative w-6 h-6 rounded overflow-hidden shrink-0 border border-white/[0.08] bg-black/40">
                      {map.image && <Image src={map.image} alt="" fill sizes="24px" className="object-cover" unoptimized />}
                    </div>
                    <span className="font-bold text-gray-200">{map.map}</span>
                  </div>
                </td>
                <td className="py-2 text-right font-black text-emerald-400">{map.wins ?? "—"}</td>
                <td className="py-2 text-right text-rose-400">{map.wins !== null ? map.matches - map.wins : "—"}</td>
                <td className="py-2 text-right text-gray-400 hidden sm:table-cell">{map.matches}</td>
                <td className="py-2 pl-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1 rounded-full bg-white/[0.08] overflow-hidden">
                      <div className="h-full bg-cyan-400" style={{ width: `${map.winRate ?? 0}%` }} />
                    </div>
                    <span className={`w-9 text-right font-bold ${winRateColor(map.winRate)}`}>
                      {map.winRate !== null ? `${map.winRate}%` : "—"}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
