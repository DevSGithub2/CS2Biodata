import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { Footer } from "@/components/home/Footer";
import { TacticalGrid } from "@/components/ui/TacticalGrid";

export const metadata: Metadata = {
  title: "Page not found",
};

// Shown for any URL the app doesn't handle (Next.js also sends a 404 status and noindex).
export default function NotFound() {
  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden font-mono flex flex-col justify-between">
      <TacticalGrid />
      <Navbar />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <SearchX className="w-10 h-10 text-amber-400" aria-hidden="true" />
        <p className="text-xs font-bold tracking-widest text-cyan-400">ERROR 404</p>
        <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-white">Page not found</h1>
        <p className="max-w-md text-sm text-gray-400">
          This page doesn&apos;t exist or has moved. Search for a player from the home page instead.
        </p>
        <Link
          href="/"
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-500/20"
        >
          Go to home page
        </Link>
      </div>

      <Footer />
    </main>
  );
}
