// One tile in the Inventory tab grid.
import Image from "next/image";
import { Tag } from "lucide-react";
import { steamItemImageLoader } from "@/lib/steamImageLoader";
import type { InventoryItem } from "@/types/player";
import {
  isSouvenir,
  isStatTrak,
  rarityColor,
  rarityGlow,
  shortWear,
  splitItemName,
} from "@/components/player/inventoryStyles";

interface InventoryItemCardProps {
  item: InventoryItem;
  isSelected: boolean;
  onSelect: () => void;
}

export function InventoryItemCard({ item, isSelected, onSelect }: InventoryItemCardProps) {
  const color = rarityColor(item);
  const { title, subtitle } = splitItemName(item);
  const wear = shortWear(item.wear);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      title={item.name}
      className={`relative group flex flex-col overflow-hidden rounded-md border bg-gradient-to-b from-[#101620] to-[#070b10] text-left transition-colors select-none ${
        isSelected ? "border-cyan-400 ring-1 ring-cyan-400/50" : "border-white/[0.07] hover:border-white/25"
      }`}
    >
      <div className="absolute left-1.5 right-1.5 top-1.5 z-10 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          {isStatTrak(item) && (
            <span className="rounded border border-[#cf6a32]/70 bg-[#cf6a32]/20 px-1 text-[8px] font-black leading-[14px] text-[#cf6a32]">
              ST
            </span>
          )}
          {isSouvenir(item) && (
            <span className="rounded border border-[#ffd700]/70 bg-[#ffd700]/15 px-1 text-[8px] font-black leading-[14px] text-[#ffd700]">
              SV
            </span>
          )}
          {item.nametag && (
            <span className="rounded border border-white/20 bg-black/60 p-0.5 text-gray-300" title={`"${item.nametag}"`}>
              <Tag className="h-2 w-2" aria-label="Has a name tag" />
            </span>
          )}
        </div>
        {wear && <span className="font-mono text-[9px] font-bold text-gray-400">{wear}</span>}
      </div>

      <div
        className="relative flex aspect-[4/3] w-full items-center justify-center px-3 pt-4"
        style={{ background: `radial-gradient(circle at 50% 55%, ${rarityGlow(item, 0.16)} 0%, transparent 70%)` }}
      >
        {item.icon ? (
          <Image
            loader={steamItemImageLoader}
            src={item.icon}
            alt=""
            width={128}
            height={96}
            className="h-auto max-h-full w-auto max-w-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.8)] transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <span className="text-[9px] text-gray-500">No image</span>
        )}
      </div>

      {/* Fixed height so every tile lines up; names without a weapon part may use both lines. */}
      <div className="h-[34px] px-2 pt-1">
        {subtitle ? (
          <>
            <p className="truncate text-[9px] leading-tight text-gray-500">{subtitle}</p>
            <p className="truncate text-[11px] font-bold leading-tight text-gray-100">{title}</p>
          </>
        ) : (
          <p className="line-clamp-2 text-[11px] font-bold leading-tight text-gray-100">{title}</p>
        )}
      </div>

      <div className="h-0.5 w-full" style={{ backgroundColor: color }} />
    </button>
  );
}
