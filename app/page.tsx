import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/home/Navbar";
import { TacticalGrid } from "@/components/ui/TacticalGrid";
import { SearchBar } from "@/components/home/SearchBar";
import { LoginErrorNotice } from "@/components/home/LoginErrorNotice";
import { CTWidget, TWidget } from "@/components/home/TelemetryWidgets";
import { Footer } from "@/components/home/Footer";


export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-hidden font-mono flex flex-col justify-between select-none">
      <TacticalGrid />
      <Navbar />

      {/* Hero Section Container */}
      <div className="relative z-10 max-w-[1700px] w-full mx-auto px-6 sm:px-12 py-8 lg:py-16 flex-1 flex flex-col items-center justify-center">
        
        {/* CRT Telemetry Tag */}
        <div className="mb-8 inline-flex items-center gap-2.5 px-4 py-1.5 bg-cyan-950/40 border border-cyan-500/50 rounded-full text-xs text-cyan-300 tracking-wider shadow-[0_0_15px_rgba(0,255,204,0.15)]">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="font-semibold uppercase tracking-widest text-[11px]">CS2BioData &amp; GC Telemetry</span>
        </div>

        {/* Dynamic Telemetry Layout */}
        <div className="w-full flex flex-col 2xl:flex-row items-center justify-between gap-12 2xl:gap-20 my-auto">
          
          {/* Left Flank: CT Force HUD */}
          <div className="hidden 2xl:flex shrink-0 justify-start">
            <CTWidget />
          </div>

          {/* Center Main Stage */}
          <div className="flex-1 min-w-0 w-full max-w-3xl flex flex-col items-center text-center px-4">
            <h1 className="text-3xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white uppercase leading-[1.05]">
              Unmask Every Player{" "}
              <span className="block my-2 text-3xl sm:text-4xl text-gray-400 font-light tracking-normal lowercase">
                in
              </span>{" "}
              <span className="block text-cyan-400 drop-shadow-[0_0_35px_rgba(0,255,204,0.5)]">
                Counter-Strike 2
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm sm:text-base text-gray-400 font-sans leading-relaxed">
              Look up any CS2 player: Steam profile, Premier rating, FACEIT Elo, VAC bans, inventory and friends.
            </p>

            {/* Tactical Badges */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs">
              <span className="px-3 py-1 bg-[#09111b] border border-cyan-700/50 text-cyan-300 font-semibold">
                Steam Profile
              </span>
              <span className="px-3 py-1 bg-[#09111b] border border-rose-800/50 text-rose-300 font-semibold">
                Premier Rating
              </span>
              <span className="px-3 py-1 bg-[#09111b] border border-amber-700/50 text-amber-300 font-semibold">
                FACEIT ELO
              </span>
              <span className="px-3 py-1 bg-[#09111b] border border-emerald-800/50 text-emerald-300 font-semibold">
                VAC Ban Check
              </span>
            </div>

            {/* Search Input Console */}
            <SearchBar />

            {/* Suspense lets the rest of the page stay prerendered (the notice reads the URL) */}
            <Suspense fallback={null}>
              <LoginErrorNotice />
            </Suspense>
          </div>

          {/* Right Flank: T Force HUD */}
          <div className="hidden 2xl:flex shrink-0 justify-end">
            <TWidget />
          </div>

        </div>
      </div>

            <Footer />
      </main>
  );
}
