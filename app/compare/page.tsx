import type { Metadata } from "next";
import { headers } from "next/headers";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { TacticalGrid } from "@/components/ui/TacticalGrid";
import { CompareForm } from "@/components/compare/CompareForm";
import { ComparePlayerCard } from "@/components/compare/ComparePlayerCard";
import { CompareTable } from "@/components/compare/CompareTable";
import { CompareMessage } from "@/components/compare/CompareMessage";
import { rateLimit } from "@/lib/rateLimit";
import { CompareQuerySchema } from "@/lib/schemas";
import { comparePlayers } from "@/lib/services/compare";
import { SteamApiError } from "@/lib/services/steam";
import type { CompareResult } from "@/types/compare";

// /compare?a=<player>&b=<player>: two players side by side. Rendered on the server, so a
// shared link opens straight to the result. Data comes from lib/services/compare.ts.

export const metadata: Metadata = {
  title: "Compare players",
  description:
    "Compare two Counter-Strike 2 players side by side: Premier rating, FACEIT level and Elo, K/D, win rate, hours played and recent form.",
  alternates: { canonical: "/compare" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

type CompareLoad =
  | { kind: "ok"; result: CompareResult }
  | { kind: "not_found"; queries: string[] }
  | { kind: "error"; message: string };

async function loadComparison(a: string, b: string): Promise<CompareLoad> {
  // Same per-visitor limit as /api/compare: each comparison costs two player lookups.
  const limited = await rateLimit({ headers: await headers() }, "compare");
  if (limited) {
    const wait = limited.headers.get("Retry-After") ?? "60";
    return { kind: "error", message: `Too many comparisons in a short time. Please wait ${wait} seconds and try again.` };
  }

  const input = CompareQuerySchema.safeParse({ a, b });
  if (!input.success) return { kind: "error", message: input.error.issues[0].message };

  try {
    const outcome = await comparePlayers(input.data.a, input.data.b);
    if ("notFound" in outcome) {
      return { kind: "not_found", queries: outcome.notFound.map((side) => (side === "a" ? a : b)) };
    }
    return { kind: "ok", result: outcome.result };
  } catch (err) {
    if (err instanceof SteamApiError) {
      console.error("[Compare page] Steam unavailable:", err);
      return { kind: "error", message: "Steam is not responding right now. Please try again in a minute." };
    }
    console.error("[Compare page Error]", err);
    return { kind: "error", message: "Something went wrong while comparing these players. Please try again." };
  }
}

async function CompareContent({ a, b }: { a: string; b: string }) {
  if (!a || !b) {
    return (
      <CompareMessage kind="intro" title="Pick two players">
        <p>Enter a SteamID64, Steam vanity name or profile link for each player.</p>
        <p className="text-xs text-gray-500">
          Stats without real data show &quot;—&quot; and never count as a win.
        </p>
      </CompareMessage>
    );
  }

  const load = await loadComparison(a, b);
  if (load.kind === "error") {
    return (
      <CompareMessage kind="error" title="Couldn't compare these players">
        <p>{load.message}</p>
      </CompareMessage>
    );
  }
  if (load.kind === "not_found") {
    return (
      <CompareMessage kind="not_found" title="Player not found">
        {load.queries.map((query) => (
          <p key={query} className="break-all">
            No Steam account matches <span className="text-gray-200">{query}</span>.
          </p>
        ))}
        <p className="text-xs text-gray-500">Check the spelling, or paste the full Steam profile link.</p>
      </CompareMessage>
    );
  }

  const { a: playerA, b: playerB, rows } = load.result;
  const winsA = rows.filter((row) => row.winner === "a").length;
  const winsB = rows.filter((row) => row.winner === "b").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-row gap-3 sm:gap-5">
        <ComparePlayerCard player={playerA} label="A" statsWon={winsA} />
        <ComparePlayerCard player={playerB} label="B" statsWon={winsB} />
      </div>
      <CompareTable
        rows={rows}
        nameA={playerA.name}
        nameB={playerB.name}
        recentMatchesA={playerA.recentForm.length}
        recentMatchesB={playerB.recentForm.length}
      />
      <p className="text-[11px] text-gray-500 text-center">
        Higher is better for every stat. &quot;—&quot; means no real data (private profile, no FACEIT account or
        never synced with our Premier bot), so that stat doesn&apos;t count for either player.
      </p>
    </div>
  );
}

export default async function ComparePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const a = firstValue(params.a);
  const b = firstValue(params.b);

  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden font-mono flex flex-col justify-between">
      <TacticalGrid />
      <Navbar />
      <div className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 flex-1 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white uppercase">Compare players</h1>
          <p className="text-sm text-gray-400">Two CS2 players side by side. Share the page link to share the result.</p>
        </header>
        <CompareForm a={a} b={b} />
        <CompareContent a={a} b={b} />
      </div>
      <Footer />
    </main>
  );
}
