// FACEIT block of the Overview tab: level, Elo and lifetime stats from the FACEIT profile,
// ADR and form from the recent matches. Full details stay on the FACEIT Intel tab.
import { FaceitSkillBadge } from "@/components/ui/FaceitSkillBadge";
import type { FaceitOverview } from "@/lib/services/combatStats";
import { formatPercent, MISSING, OverviewStatTile } from "@/components/player/OverviewStatTile";

const LIFETIME = "FACEIT lifetime";

export function OverviewFaceitCard({ faceit, loading }: { faceit: FaceitOverview | null; loading: boolean }) {
  return (
    <div className="rounded-lg bg-[#070b12]/95 border border-white/[0.08] p-5 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-white/[0.06]">
        <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">
          FACEIT PERFORMANCE
          {faceit?.nickname && <span className="ml-2 text-orange-400 normal-case tracking-normal">{faceit.nickname}</span>}
        </span>
        {faceit && (
          <span className="flex items-center gap-2 text-[11px] font-bold text-orange-300 bg-orange-950/40 px-2.5 py-0.5 rounded border border-orange-500/30">
            {faceit.level != null && <FaceitSkillBadge level={faceit.level} size={16} />}
            {faceit.elo != null ? `${faceit.elo.toLocaleString()} ELO` : "LEVEL " + (faceit.level ?? MISSING)}
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-[11px] text-gray-500">Loading FACEIT stats…</p>
      ) : !faceit ? (
        <p className="text-[11px] text-gray-500">No FACEIT CS2 profile found for this player.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <OverviewStatTile label="MATCHES" value={faceit.matches?.toLocaleString() ?? MISSING} source={LIFETIME} />
            <OverviewStatTile label="WIN RATE" value={formatPercent(faceit.winRate)} source={LIFETIME} />
            <OverviewStatTile label="K/D RATIO" value={faceit.kdRatio?.toFixed(2) ?? MISSING} source={LIFETIME} />
            <OverviewStatTile label="HEADSHOT %" value={formatPercent(faceit.headshotPct)} source={LIFETIME} />
            <OverviewStatTile
              label="ADR"
              value={faceit.adr ? faceit.adr.adr.toFixed(1) : MISSING}
              source={faceit.adr?.matches ? `Last ${faceit.adr.matches} matches` : LIFETIME}
            />
            <OverviewStatTile label="LEVEL" value={faceit.level != null ? String(faceit.level) : MISSING} source="FACEIT CS2" />
          </div>

          {faceit.recentForm.length > 0 && (
            <div className="mt-4 flex items-center gap-2 text-[11px]">
              <span className="text-gray-500 uppercase font-bold">Recent form</span>
              {faceit.recentForm.map((result, index) => (
                <span
                  key={index}
                  className={`w-6 h-6 flex items-center justify-center rounded font-black border ${
                    result === "W"
                      ? "text-emerald-400 bg-emerald-950/50 border-emerald-500/30"
                      : "text-rose-400 bg-rose-950/50 border-rose-500/30"
                  }`}
                  aria-label={result === "W" ? "Win" : "Loss"}
                >
                  {result}
                </span>
              ))}
              <span className="text-gray-500">newest first</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
