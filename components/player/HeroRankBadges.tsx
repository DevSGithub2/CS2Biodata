import React from "react";
import Image from "next/image";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { banAgeLabel } from "./friendsHelpers";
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

export interface HeroSecurity {
  vacBans: number;
  gameBans: number;
  communityBanned: boolean;
  economyBan: string;
  daysSinceLastBan: number | null;
}

interface HeroRankBadgesProps {
  premierRating: number;
  premierTier: ReturnType<typeof getPremierTier>;
  resolvedFaceitLevel: number | null;
  faceitElo: number;
  security: HeroSecurity;
}

const BADGE_CLASS = "flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] min-w-0";

// Short list of the bans on record, e.g. ["1 VAC", "2 GAME"]; empty for a clean account.
export function banSummary(security: HeroSecurity): string[] {
  const parts: string[] = [];
  if (security.vacBans > 0) parts.push(`${security.vacBans} VAC`);
  if (security.gameBans > 0) parts.push(`${security.gameBans} GAME`);
  if (security.communityBanned) parts.push("COMMUNITY");
  if (security.economyBan !== "none") parts.push("TRADE");
  return parts;
}

// Right side of the player hero: Premier (only when the player has a rating), FACEIT Elo and ban record.
export function HeroRankBadges({
  premierRating,
  premierTier,
  resolvedFaceitLevel,
  faceitElo,
  security,
}: HeroRankBadgesProps) {
  const bans = banSummary(security);
  const isClean = bans.length === 0;
  const lastBan = isClean ? null : banAgeLabel(security.daysSinceLastBan);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3 w-full xl:w-[230px] shrink-0">
      {/* Premier comes from the Steam bot; without a rating there is nothing honest to show. */}
      {premierRating > 0 && (
        <div className={BADGE_CLASS}>
          <div className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <CS2PremierIcon className="w-5 h-5" color={premierTier.hex || premierTier.colorHex} />
          </div>
          <div className="flex flex-col font-mono">
            <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">CS2 PREMIER</span>
            <span className="text-sm font-black" style={{ color: premierTier.textHex }}>
              {premierRating.toLocaleString()}
            </span>
          </div>
        </div>
      )}

      <div className={BADGE_CLASS}>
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
          <span className={`text-sm font-black ${faceitElo > 0 ? "text-orange-400" : "text-gray-400"}`}>
            {faceitElo > 0 ? `${faceitElo.toLocaleString()} ELO` : "NO ACCOUNT"}
          </span>
        </div>
      </div>

      <div className={`${BADGE_CLASS} ${isClean ? "" : "border-rose-500/30 bg-rose-500/[0.05]"}`}>
        <div className={`p-2 rounded-lg ${isClean ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-rose-500/10 border border-rose-500/20"}`}>
          {isClean ? <ShieldCheck className="w-5 h-5 text-emerald-400" /> : <ShieldAlert className="w-5 h-5 text-rose-400" />}
        </div>
        <div className="flex flex-col font-mono min-w-0">
          <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">BAN RECORD</span>
          <span className={`text-xs font-black tracking-wider ${isClean ? "text-emerald-400" : "text-rose-400"}`}>
            {isClean ? "NO BANS" : bans.join(" · ")}
          </span>
          {lastBan && <span className="text-[10px] text-gray-400">last ban {lastBan}</span>}
        </div>
      </div>
    </div>
  );
}
