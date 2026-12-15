import React from "react";
import Image from "next/image";
import { getOfficialFaceitBadge } from "@/lib/cs2-assets";
import type { PlayerFaceitData } from "@/types/player";

// Small FACEIT summary (level badge, Elo, linked status) shown next to the Premier card.
export function FaceitLevelCard({ faceit }: { faceit: PlayerFaceitData }) {
  const faceitLvl = Number(faceit?.skillLevel || faceit?.skill_level || faceit?.level || 0);
  const faceitElo = Number(faceit?.elo || faceit?.faceitElo || 0);
  const hasFaceit = Boolean(faceitLvl > 0 || faceitElo > 0 || faceit?.nickname || faceit?.player_id);
  const faceitBadge = hasFaceit ? getOfficialFaceitBadge(faceitLvl || 1) : null;

  return (
  <div className="rounded-xl bg-[#090b10] border border-white/[0.08] p-5 flex items-center justify-between shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
    <div className="flex items-center gap-3.5">
      <div className="w-12 h-12 rounded-xl bg-black/60 border border-white/[0.08] flex items-center justify-center shrink-0 p-1">
        {hasFaceit && faceitBadge ? (
          <Image
            src={faceitBadge.badgePath}
            alt={`FACEIT Level ${faceitLvl}`}
            width={36}
            height={36}
            className="w-9 h-9 object-contain drop-shadow-[0_2px_10px_rgba(255,85,0,0.35)]"
          />
        ) : (
          <div className="w-9 h-9 rounded-full border border-white/[0.1] bg-white/[0.02] flex items-center justify-center text-[10px] font-bold text-gray-500">
            —
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase text-gray-400">
          <svg viewBox="0 0 24 24" fill="#FF5500" className="w-3.5 h-3.5">
            <path d="M23.999 2.001c-.027-.378-.291-.7-.674-.823-.384-.123-.807-.024-1.091.254L.373 22.31c-.347.34-.407.876-.145 1.282.261.406.748.591 1.22.463L23.473 18.1c.334-.092.585-.357.653-.695.068-.337-.048-.686-.303-.912l-8.629-7.657L23.8 2.593c.139-.164.208-.378.199-.592z" />
          </svg>
          <span>FACEIT</span>
          {hasFaceit && faceitLvl > 0 && (
            <span className="text-[9px] px-1.5 py-0.5 rounded font-black text-[#FF5500] bg-[#FF5500]/15 border border-[#FF5500]/30">
              LVL {faceitLvl}
            </span>
          )}
        </div>

        <div className="text-lg font-black tracking-tight text-white mt-0.5 font-mono">
          {faceitElo > 0 ? (
            <span>
              {faceitElo.toLocaleString()}{" "}
              <span className="text-[11px] font-bold text-[#FF5500]">ELO</span>
            </span>
          ) : (
            <span className="text-xs font-bold text-gray-500 uppercase">UNLINKED</span>
          )}
        </div>
      </div>
    </div>

    <div className="text-right">
      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
        STATUS
      </span>
      <span className="text-xs font-bold font-mono text-emerald-400">
        {hasFaceit ? "VERIFIED" : "STANDBY"}
      </span>
    </div>
  </div>
  );
}
