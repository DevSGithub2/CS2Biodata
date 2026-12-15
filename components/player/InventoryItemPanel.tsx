// Right-hand panel of the Inventory tab: big preview and details of the selected item.
import Image from "next/image";
import { ExternalLink, Eye, Tag } from "lucide-react";
import { steamItemImageLoader } from "@/lib/steamImageLoader";
import type { InventoryItem } from "@/types/player";
import { getRarityStyle, isStatTrak } from "@/components/player/inventoryStyles";

interface InventoryItemPanelProps {
  item: InventoryItem | null;
  onOpen3D: () => void;
}

function DetailRow({ label, value, valueClass }: { label: string; value: string; valueClass: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-500 text-[11px]">{label}</span>
      <span className={`font-bold ${valueClass}`}>{value}</span>
    </div>
  );
}

export function InventoryItemPanel({ item, onOpen3D }: InventoryItemPanelProps) {
  if (!item) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-gray-500">
        Select an item from the inventory grid to inspect
      </div>
    );
  }

  const rarity = getRarityStyle(item.rarityColor);
  const statTrak = isStatTrak(item);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
        <span className="text-[10px] text-gray-400 uppercase font-bold tracking-widest flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-cyan-400" />
          INSPECT TELEMETRY
        </span>
        <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.1] ${rarity.name}`}>
          {rarity.label}
        </span>
      </div>

      <div
        className="relative w-full h-56 rounded-md border border-white/[0.08] flex items-center justify-center p-4 overflow-hidden"
        style={{ background: `radial-gradient(circle, ${rarity.bgGlow} 0%, #05080e 100%)` }}
      >
        {item.icon ? (
          <Image
            loader={steamItemImageLoader}
            src={item.icon}
            alt={item.name}
            width={320}
            height={240}
            className="max-h-[92%] max-w-[92%] w-auto h-auto object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.95)] scale-110"
          />
        ) : (
          <span className="text-xs text-gray-500">Asset Missing</span>
        )}
      </div>

      <div>
        <h4 className={`text-base font-black leading-snug ${rarity.name}`}>{item.name}</h4>
        <p className="text-xs text-gray-400 mt-0.5">{item.wear || "Standard Condition"}</p>

        {item.nametag && (
          <div className="mt-2 flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/40 border border-amber-500/30 text-amber-300 text-[11px]">
            <Tag className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="font-semibold">&quot;{item.nametag}&quot;</span>
          </div>
        )}

        {item.stickers && (
          <div className="mt-2 p-2 rounded bg-white/[0.03] border border-white/[0.08] text-[10px] text-gray-400">
            <span className="text-gray-500 font-bold block mb-0.5">APPLIED STICKERS:</span>
            <span>{item.stickers}</span>
          </div>
        )}
      </div>

      <div className="space-y-2 pt-3 border-t border-white/[0.08] text-xs">
        <DetailRow label="Item Class" value={item.weapon || item.type} valueClass="text-gray-200 uppercase" />
        <DetailRow label="Wear State" value={item.wear || "Vanilla"} valueClass="text-gray-200" />
        <DetailRow
          label="StatTrak™ Certified"
          value={statTrak ? "YES" : "NO"}
          valueClass={statTrak ? "text-[#cf6a32]" : "text-gray-500"}
        />
        <DetailRow label="Valve Rarity" value={rarity.label} valueClass={rarity.name} />
      </div>

      <div className="pt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpen3D}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/40 hover:border-cyan-400 text-xs font-bold text-cyan-300 hover:text-cyan-200 transition-all shadow-[0_0_12px_rgba(6,182,212,0.15)] active:scale-98 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-cyan-400" />
          <span>3D VIEW</span>
        </button>
        <a
          href={`https://steamcommunity.com/market/listings/730/${encodeURIComponent(item.name)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] hover:border-white/25 text-xs font-bold text-gray-200 hover:text-white transition-all active:scale-98 text-center"
        >
          <span>Steam Market</span>
          <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
        </a>
      </div>
    </div>
  );
}
