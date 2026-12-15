// One tile in the Inventory tab grid.
import Image from "next/image";
import { Tag } from "lucide-react";
import { steamItemImageLoader } from "@/lib/steamImageLoader";
import type { InventoryItem } from "@/types/player";
import { getRarityStyle, isStatTrak } from "@/components/player/inventoryStyles";

interface InventoryItemCardProps {
  item: InventoryItem;
  isSelected: boolean;
  onSelect: () => void;
}

export function InventoryItemCard({ item, isSelected, onSelect }: InventoryItemCardProps) {
  const rarity = getRarityStyle(item.rarityColor);
  const isSouvenir = (item.name || "").includes("Souvenir");

  return (
    <div
      onClick={onSelect}
      className={`relative group cursor-pointer aspect-[1/1.05] rounded-md bg-gradient-to-b from-[#111722] to-[#070b10] border transition-all duration-150 flex flex-col justify-between overflow-hidden select-none ${
        isSelected
          ? "border-cyan-400 ring-2 ring-cyan-400/40 shadow-[0_0_20px_rgba(0,255,204,0.3)] scale-[1.02]"
          : "border-white/[0.08] hover:border-white/30"
      } ${rarity.glow}`}
    >
      <div className="absolute top-1.5 left-1.5 flex items-center gap-1 z-10">
        {isStatTrak(item) && (
          <span className="px-1.5 py-0.2 rounded bg-[#cf6a32]/30 border border-[#cf6a32]/80 text-[8px] font-black text-[#cf6a32]">
            ST™
          </span>
        )}
        {isSouvenir && (
          <span className="px-1.5 py-0.2 rounded bg-[#ffd700]/30 border border-[#ffd700]/80 text-[8px] font-black text-[#ffd700]">
            SV
          </span>
        )}
        {item.nametag && (
          <span className="p-0.5 rounded bg-black/60 border border-white/20 text-gray-300" title={`"${item.nametag}"`}>
            <Tag className="w-2.5 h-2.5" />
          </span>
        )}
      </div>

      <div className="w-full h-full flex items-center justify-center p-3 relative">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none rounded-t-md"
          style={{ background: `radial-gradient(circle, ${rarity.bgGlow} 0%, transparent 70%)` }}
        />
        {item.icon ? (
          <Image
            loader={steamItemImageLoader}
            src={item.icon}
            alt={item.name}
            width={128}
            height={96}
            className="max-h-[85%] max-w-[85%] w-auto h-auto object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.9)] group-hover:scale-110 transition-transform duration-200"
          />
        ) : (
          <span className="text-[9px] text-gray-500">No Asset</span>
        )}
      </div>

      <div className="px-2 pb-2 pt-1 z-10 bg-gradient-to-t from-black/95 via-black/60 to-transparent">
        <p className="text-[10px] font-bold text-gray-200 truncate leading-tight">{item.name}</p>
        <p className="text-[8px] text-gray-500 truncate mt-0.5">{item.wear}</p>
      </div>

      <div className={`w-full h-1.5 ${rarity.bar}`} />
    </div>
  );
}
