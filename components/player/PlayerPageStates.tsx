import React from "react";
import Link from "next/link";
import { Loader2, SearchX, AlertTriangle, Lock, RotateCw, ArrowLeft } from "lucide-react";

// Full-page states for /player/[id]: shown instead of the profile while it loads or fails.

export function PlayerLoading({ query }: { query: string }) {
  return (
    <div role="status" className="h-[55vh] flex flex-col items-center justify-center gap-3 text-cyan-400 text-center px-4">
      <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
      <p className="text-xs uppercase tracking-widest animate-pulse break-all">
        Loading player profile: {query}
      </p>
    </div>
  );
}

function BackToSearchLink() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-300 transition hover:border-cyan-400 hover:text-cyan-300"
    >
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      Back to search
    </Link>
  );
}

export function PlayerNotFound({ query }: { query: string }) {
  return (
    <div role="alert" className="h-[55vh] flex flex-col items-center justify-center gap-4 text-center max-w-md mx-auto px-4">
      <SearchX className="w-10 h-10 text-amber-400" aria-hidden="true" />
      <h1 className="text-lg font-bold uppercase text-white">Player not found</h1>
      <p className="text-sm text-gray-400 break-all">
        No Steam account matches <span className="text-gray-200">{query}</span>.
      </p>
      <p className="text-xs text-gray-500">
        Check the spelling, or paste the full Steam profile link (steamcommunity.com/id/… or /profiles/…).
      </p>
      <BackToSearchLink />
    </div>
  );
}

export function PlayerLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="h-[55vh] flex flex-col items-center justify-center gap-4 text-center max-w-md mx-auto px-4">
      <AlertTriangle className="w-10 h-10 text-rose-500" aria-hidden="true" />
      <h1 className="text-lg font-bold uppercase text-white">Couldn&apos;t load this profile</h1>
      <p className="text-sm text-gray-400">{message}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-500/20"
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
        <BackToSearchLink />
      </div>
    </div>
  );
}

// Shown above the profile when Steam reports it as private (or friends-only).
export function PrivateProfileNotice() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-sm text-amber-200">
      <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
      <p>
        <span className="font-bold">This Steam profile is private.</span>{" "}
        <span className="text-amber-200/80">
          Steam hides inventory, friends and playtime for private profiles, so those sections may be empty.
        </span>
      </p>
    </div>
  );
}
