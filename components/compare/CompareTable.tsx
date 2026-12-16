import type { CompareRow, CompareStatKey, CompareWinner } from "@/types/compare";

// The stat-by-stat table. The better value is marked with "▲ Better" text as well as colour,
// so the result doesn't depend on seeing colours; "—" means no real data for that player.

function formatValue(key: CompareStatKey, value: number | null, recentMatches: number): string {
  if (value === null) return "—";
  switch (key) {
    case "faceitLevel":
      return `Level ${value}`;
    case "kdRatio":
      return value.toFixed(2);
    case "winRate":
      return `${value}%`;
    case "hoursPlayed":
      return `${value.toLocaleString("en-US")} h`;
    case "recentWins":
      return `${value} of ${recentMatches}`;
    default:
      return value.toLocaleString("en-US");
  }
}

function ValueCell({ text, isBetter, isTie }: { text: string; isBetter: boolean; isTie: boolean }) {
  return (
    <td
      className={`px-3 py-3 text-center font-mono text-sm ${
        isBetter ? "bg-cyan-500/10 text-cyan-200 font-black" : "text-gray-300"
      }`}
    >
      <span className="block">{text}</span>
      {isBetter && <span className="block text-[10px] uppercase tracking-wider text-cyan-300">▲ Better</span>}
      {isTie && <span className="block text-[10px] uppercase tracking-wider text-gray-400">= Tie</span>}
    </td>
  );
}

function isSide(winner: CompareWinner, side: "a" | "b") {
  return winner === side;
}

interface CompareTableProps {
  rows: CompareRow[];
  nameA: string;
  nameB: string;
  recentMatchesA: number;
  recentMatchesB: number;
}

export function CompareTable({ rows, nameA, nameB, recentMatchesA, recentMatchesB }: CompareTableProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#070b12]/95 overflow-hidden">
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">
          Stat comparison between {nameA} and {nameB}. Higher is better for every stat.
        </caption>
        <thead>
          <tr className="border-b border-white/[0.08] bg-black/40 text-[11px] uppercase tracking-widest text-gray-400">
            <th scope="col" className="px-3 py-3 text-left font-bold w-[34%]">Stat</th>
            <th scope="col" className="px-3 py-3 text-center font-bold truncate">{nameA}</th>
            <th scope="col" className="px-3 py-3 text-center font-bold truncate">{nameB}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row" className="px-3 py-3 text-left text-xs font-bold text-gray-300">
                {row.label}
              </th>
              <ValueCell
                text={formatValue(row.key, row.a, recentMatchesA)}
                isBetter={isSide(row.winner, "a")}
                isTie={row.winner === "tie"}
              />
              <ValueCell
                text={formatValue(row.key, row.b, recentMatchesB)}
                isBetter={isSide(row.winner, "b")}
                isTie={row.winner === "tie"}
              />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
