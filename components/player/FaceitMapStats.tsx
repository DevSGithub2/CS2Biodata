// FACEIT tab: lifetime stats per map (matches, win rate, K/D, ADR), most played first.
import Image from "next/image";
import type { FaceitMapStats as MapStats } from "@/lib/services/faceit";

export function winRateColor(winRate: number | null): string {
  if (winRate === null) return "text-zinc-400";
  if (winRate >= 55) return "text-emerald-400";
  if (winRate >= 45) return "text-amber-300";
  return "text-rose-400";
}

export function FaceitMapStats({ maps }: { maps: MapStats[] }) {
  if (maps.length === 0) return null;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#121316] p-5 shadow-2xl">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.06]">
        <span className="text-[11px] font-black tracking-widest text-zinc-300 font-mono uppercase">Map performance</span>
        <span className="text-[10px] text-zinc-500 font-mono">FACEIT lifetime · most played first</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2">
        {maps.map((map) => (
          <div key={map.map} className="relative overflow-hidden rounded-lg border border-white/[0.08] bg-black/40">
            {map.image && (
              <Image
                src={map.image}
                alt=""
                fill
                sizes="200px"
                className="object-cover opacity-25"
                unoptimized
              />
            )}
            <div className="relative p-3 font-mono">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-black text-white">{map.map}</span>
                <span className="text-[10px] text-zinc-400">{map.matches} played</span>
              </div>
              <div className={`mt-1 text-lg font-black ${winRateColor(map.winRate)}`}>
                {map.winRate !== null ? `${map.winRate}%` : "—"}
                <span className="ml-1 text-[10px] font-bold text-zinc-500">WIN</span>
              </div>
              <div className="h-1 mt-1 rounded-full bg-white/[0.08] overflow-hidden">
                <div className="h-full bg-[#FF5500]" style={{ width: `${map.winRate ?? 0}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-zinc-400">
                <span>
                  K/D <b className="text-zinc-200">{map.kdRatio?.toFixed(2) ?? "—"}</b>
                </span>
                <span>
                  ADR <b className="text-zinc-200">{map.adr?.toFixed(1) ?? "—"}</b>
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
