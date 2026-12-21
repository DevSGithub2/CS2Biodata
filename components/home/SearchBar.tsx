"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ChevronRight, ArrowRightLeft } from "lucide-react";

// Example profile shown under the search box so visitors can try the site in one click.
const EXAMPLE_PROFILES = [
  { name: "DevS_101", steamId: "https://steamcommunity.com/id/DevS_101" }
];

export function SearchBar() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAudit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSubmitting(true);
    router.push(`/player/${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleQuickLoad = (steamId: string) => {
    setIsSubmitting(true);
    router.push(`/player/${encodeURIComponent(steamId)}`);
  };

  return (
    <div className="w-full max-w-2xl flex flex-col items-center mt-8">
      {/* Precision Search Console */}
      <form onSubmit={handleAudit} className="w-full">
        <div className="relative group flex items-stretch bg-[#05080c] border-2 border-cyan-500/60 shadow-[0_0_25px_rgba(0,255,204,0.18)] focus-within:border-cyan-400 focus-within:shadow-[0_0_35px_rgba(0,255,204,0.35)] focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-cyan-300 transition-all">
          <div className="pl-4 flex items-center justify-center text-cyan-400">
            <Search className="w-4 h-4 opacity-70 group-focus-within:opacity-100 transition-opacity" />
          </div>

          <input
            type="text"
            aria-label="Steam profile URL, vanity name or SteamID64"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Paste Steam profile URL, Vanity ID, or SteamID64..."
            className="flex-1 min-w-0 bg-transparent px-4 py-4 text-xs sm:text-sm text-gray-100 placeholder-gray-500 focus:outline-none font-mono"
          />

          <button
            type="submit"
            disabled={isSubmitting}
            aria-label="Analyze player"
            className="relative shrink-0 bg-gradient-to-r from-cyan-400 to-cyan-300 hover:from-cyan-300 hover:to-cyan-200 text-black font-black text-xs sm:text-sm px-4 sm:px-8 py-4 tracking-widest uppercase transition-all duration-150 active:scale-95 flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,255,204,0.4)]"
          >
            {/* Text hidden on phones so the input keeps enough room; aria-label names the button. */}
            <span className="hidden sm:inline">{isSubmitting ? "SYNCING..." : "ANALYZE"}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Example profile quick-select */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-gray-400">
        <span className="uppercase text-gray-500 font-bold tracking-wider text-[11px] mr-1">
          TRY AN EXAMPLE:
        </span>
        {EXAMPLE_PROFILES.map((pro) => (
          <button
            key={pro.name}
            type="button"
            onClick={() => handleQuickLoad(pro.steamId)}
            className="px-2.5 py-1 bg-[#070d14] border border-cyan-950 hover:border-cyan-500/60 text-gray-300 hover:text-cyan-300 transition-all duration-150 rounded text-[11px] font-mono hover:shadow-[0_0_10px_rgba(0,255,204,0.15)]"
          >
            {pro.name}
          </button>
        ))}
      </div>

      {/* Also shown on phones, where the Navbar hides its links. */}
      <Link
        href="/compare"
        className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300 hover:text-cyan-200 underline-offset-4 hover:underline transition-colors"
      >
        <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
        Compare two players
      </Link>
    </div>
  );
}
