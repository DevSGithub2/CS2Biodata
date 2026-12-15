import React from "react";
import Image from "next/image";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import type { getPremierTier } from "@/lib/cs2-assets";

// Official CS2 Premier Medal Icon
function CS2PremierIcon({ className = "w-4 h-4", color = "#ffdb38" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"
        fill={color}
        fillOpacity="0.25"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11" r="3" stroke={color} strokeWidth="1.5" />
      <path d="M12 8V14M9 11H15" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

// Official FACEIT Chevron
function FaceitLogoIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="#FF5500" className={className}>
      <path d="M23.999 2.001c-.027-.378-.291-.7-.674-.823-.384-.123-.807-.024-1.091.254L.373 22.31c-.347.34-.407.876-.145 1.282.261.406.748.591 1.22.463L23.473 18.1c.334-.092.585-.357.653-.695.068-.337-.048-.686-.303-.912l-8.629-7.657L23.8 2.593c.139-.164.208-.378.199-.592z" />
    </svg>
  );
}

interface HeroRankBadgesProps {
  premierRating: number;
  premierTier: ReturnType<typeof getPremierTier>;
  resolvedFaceitLevel: number | null;
  faceitElo: number;
  isCleanStanding: boolean;
}

// Right side of the player hero: Premier rating, FACEIT Elo and VAC/ban standing.
export function HeroRankBadges({
  premierRating,
  premierTier,
  resolvedFaceitLevel,
  faceitElo,
  isCleanStanding,
}: HeroRankBadgesProps) {
  const isPremierRanked = premierRating > 0;

  return (
    <div className="flex flex-wrap items-center justify-start 2xl:justify-end gap-3 w-full 2xl:w-auto 2xl:ml-auto shrink-0">
      {/* Premier Rating Badge */}
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] min-w-[140px]">
        <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
          <CS2PremierIcon className="w-5 h-5" color={(premierTier.hex || premierTier.colorHex)} />
        </div>
        <div className="flex flex-col font-mono">
          <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">CS2 PREMIER</span>
          <span className="text-sm font-black" style={{ color: isPremierRanked ? premierTier.textHex : "#9ca3af" }}>
            {isPremierRanked ? premierRating.toLocaleString() : (premierRating > 0 ? "CALIBRATING" : "UNRANKED")}
          </span>
        </div>
      </div>

      {/* FACEIT Elo Badge */}
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] min-w-[140px]">
        <div className="p-1 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center min-w-[36px] min-h-[36px]">
          {resolvedFaceitLevel ? (
            <Image
              src={`/faceit/faceit${resolvedFaceitLevel}.svg`}
              alt={`FACEIT Level ${resolvedFaceitLevel}`}
              width={28}
              height={28}
              className="w-7 h-7 object-contain drop-shadow-[0_0_10px_rgba(255,100,0,0.4)]"
            />
          ) : (
            <FaceitLogoIcon className="w-5 h-5" />
          )}
        </div>
        <div className="flex flex-col font-mono">
          <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">FACEIT ELO</span>
          <span className="text-sm font-black text-orange-400">
            {faceitElo > 0 ? `${faceitElo} ELO` : "UNRANKED"}
          </span>
        </div>
      </div>

      {/* Valve Security Standing */}
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] min-w-[140px]">
        <div className={`p-2 rounded-lg ${isCleanStanding ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-rose-500/10 border border-rose-500/20"}`}>
          {isCleanStanding ? (
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-rose-400" />
          )}
        </div>
        <div className="flex flex-col font-mono">
          <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">VALVE SECURITY</span>
          <span className={`text-xs font-black tracking-wider ${isCleanStanding ? "text-emerald-400" : "text-rose-400"}`}>
            {isCleanStanding ? "CLEAN STANDING" : "RESTRICTED"}
          </span>
        </div>
      </div>
    </div>
  );
}
