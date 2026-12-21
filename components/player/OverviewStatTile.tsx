// One labelled number on the Overview tab, with where it comes from underneath.
export function OverviewStatTile({ label, value, source }: { label: string; value: string; source: string }) {
  return (
    <div className="p-3 rounded bg-white/[0.02] border border-white/[0.05]">
      <span className="text-[10px] text-gray-400 uppercase font-bold">{label}</span>
      <div className="text-2xl font-black text-white mt-1">{value}</div>
      <span className="text-[10px] text-gray-500">{source}</span>
    </div>
  );
}

export const MISSING = "—";

export function formatPercent(value: number | null | undefined): string {
  return value == null ? MISSING : `${value}%`;
}
