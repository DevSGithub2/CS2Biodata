"use client"; // Error boundaries must be Client Components.

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCw } from "lucide-react";

// Fallback for unexpected crashes while rendering a page. `retry` (the Next.js 16 name
// for the older `reset`) re-renders the page that failed.
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 font-mono flex flex-col items-center justify-center gap-4 px-6 text-center">
      <AlertTriangle className="w-10 h-10 text-rose-500" aria-hidden="true" />
      <h1 className="text-2xl font-black uppercase tracking-wider text-white">Something went wrong</h1>
      <p className="max-w-md text-sm text-gray-400">
        An unexpected error stopped this page from loading. Try again, or go back to the home page.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-500/20"
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-300 transition hover:border-cyan-400 hover:text-cyan-300"
        >
          Home page
        </Link>
      </div>
    </main>
  );
}
