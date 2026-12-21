import React from "react";
import { getPremierTier } from "@/lib/cs2-assets";

// The slanted coloured Premier rating badge used in the Skill Groups tab.
export function PremierRatingBanner({
  rating,
  size = "md",
}: {
  rating?: number | null;
  size?: "sm" | "md" | "lg";
}) {
  if (!rating || rating <= 0) {
    return (
      <div className="inline-flex items-center px-3 py-1 rounded bg-[#10141d] border border-white/[0.08] text-gray-500 font-bold tracking-widest text-[10px] uppercase">
        UNRANKED
      </div>
    );
  }

  const tier = getPremierTier(rating);
  const isLarge = size === "lg";
  const isSmall = size === "sm";

  return (
    <div
      className={`relative inline-flex items-center skew-x-[-12deg] rounded-sm overflow-hidden border shadow-lg transition-transform ${
        isLarge
          ? "px-3.5 py-1.5 min-w-[130px]"
          : isSmall
          ? "px-2 py-0.5 min-w-[80px]"
          : "px-3 py-1 min-w-[110px]"
      }`}
      style={{
        backgroundColor: `${tier.colorHex}20`,
        borderColor: `${tier.colorHex}70`,
        boxShadow: `0 0 16px ${tier.colorHex}25`,
      }}
    >
      <div className="flex items-center gap-1 mr-2 pl-0.5">
        <span
          className={`block ${isLarge ? "w-1.5 h-6" : isSmall ? "w-0.5 h-3.5" : "w-1 h-5"} rounded-xs`}
          style={{ backgroundColor: tier.colorHex }}
        />
        <span
          className={`block ${isLarge ? "w-1.5 h-6" : isSmall ? "w-0.5 h-3.5" : "w-1 h-5"} rounded-xs`}
          style={{ backgroundColor: tier.colorHex }}
        />
      </div>

      <span
        className={`skew-x-[12deg] font-black italic tracking-wide text-right flex-1 ${
          isLarge ? "text-lg" : isSmall ? "text-xs" : "text-sm"
        }`}
        style={{ color: tier.textHex }}
      >
        {rating.toLocaleString()}
      </span>
    </div>
  );
}
