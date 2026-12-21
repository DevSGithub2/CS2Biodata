"use client";
// "Open a profile without signing in": type a Steam username, SteamID64 or profile URL.
// This only opens that player's page; it never signs anyone in, because typing an ID
// doesn't prove the account belongs to you (only Steam's own login does).
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function ProfileLookupForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const trimmed = query.trim();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed) return;
    router.push(`/player/${encodeURIComponent(trimmed)}`);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2" role="search">
      <label htmlFor="profile-lookup" className="block text-xs font-bold text-gray-300">
        Or open a profile without signing in
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
          <input
            id="profile-lookup"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            placeholder="Username, SteamID64 or profile URL"
            className="w-full rounded-lg border border-white/[0.1] bg-[#060a10] py-2.5 pl-9 pr-3 text-sm text-gray-100 placeholder:text-gray-600 transition focus:border-cyan-500/70 focus:outline-none focus:ring-2 focus:ring-cyan-500/25"
          />
        </div>
        <button
          type="submit"
          disabled={!trimmed}
          className="rounded-lg border border-cyan-500/50 bg-cyan-950/40 px-4 text-xs font-bold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Open
        </button>
      </div>
      <p className="text-[11px] text-gray-500">Example: DevS_101, 76561198877011661 or steamcommunity.com/id/…</p>
    </form>
  );
}
