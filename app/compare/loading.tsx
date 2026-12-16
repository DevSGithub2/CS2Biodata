import { Loader2 } from "lucide-react";
import { Navbar } from "@/components/home/Navbar";
import { TacticalGrid } from "@/components/ui/TacticalGrid";

// Shown while /compare loads both players (next/form prefetches this during navigation).
export default function CompareLoading() {
  return (
    <main className="relative min-h-screen bg-[#04070a] text-gray-200 overflow-x-hidden font-mono flex flex-col">
      <TacticalGrid />
      <Navbar />
      <div role="status" className="relative z-10 flex-1 flex flex-col items-center justify-center gap-3 text-cyan-400 text-center px-4">
        <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
        <p className="text-xs uppercase tracking-widest animate-pulse">Comparing players…</p>
      </div>
    </main>
  );
}
