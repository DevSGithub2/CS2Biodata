// Right-hand panel of the Inventory tab: preview and Steam's details for the selected item.
import Image from "next/image";
import { ExternalLink, Eye, Tag } from "lucide-react";
import { steamItemImageLoader } from "@/lib/steamImageLoader";
import type { InventoryItem } from "@/types/player";
import { rarityColor, rarityGlow, splitItemName } from "@/components/player/inventoryStyles";

interface InventoryItemPanelProps {
  item: InventoryItem | null;
  onOpen3D: () => void;
}

function DetailRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-gray-500">{label}</dt>
      <dd className="truncate text-right font-semibold text-gray-200" style={color ? { color } : undefined}>
        {value}
      </dd>
    </div>
  );
}

export function InventoryItemPanel({ item, onOpen3D }: InventoryItemPanelProps) {
  if (!item) {
    return (
      <div className="flex h-full items-center justify-center py-10 text-xs text-gray-500">
        Select an item to see its details
      </div>
    );
  }

  const color = rarityColor(item);
  const { title, subtitle } = splitItemName(item);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
        <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          <Eye className="h-3.5 w-3.5 text-cyan-400" />
          Item details
        </span>
        {item.rarity && (
          <span
            className="rounded border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[10px] font-black uppercase"
            style={{ color }}
          >
            {item.rarity}
          </span>
        )}
      </div>

      <div
        className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-md border border-white/[0.08] p-4"
        style={{ background: `radial-gradient(circle, ${rarityGlow(item, 0.22)} 0%, #05080e 75%)` }}
      >
        {item.icon ? (
          <Image
            loader={steamItemImageLoader}
            src={item.icon}
            alt={item.name}
            width={320}
            height={240}
            className="h-auto max-h-full w-auto max-w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.9)]"
          />
        ) : (
          <span className="text-xs text-gray-500">No image</span>
        )}
      </div>

      <div>
        {subtitle && <p className="text-[11px] text-gray-500">{subtitle}</p>}
        <h4 className="text-sm font-black leading-snug" style={{ color }}>
          {title}
        </h4>

        {item.nametag && (
          <div className="mt-2 flex items-center gap-1.5 rounded border border-amber-500/30 bg-amber-950/40 px-2 py-1 text-[11px] text-amber-300">
            <Tag className="h-3 w-3 shrink-0 text-amber-400" />
            <span className="font-semibold">&quot;{item.nametag}&quot;</span>
          </div>
        )}

        {item.stickers && (
          <div className="mt-2 rounded border border-white/[0.08] bg-white/[0.03] p-2 text-[10px] text-gray-400">
            <span className="mb-0.5 block font-bold text-gray-500">STICKERS</span>
            <span>{item.stickers}</span>
          </div>
        )}
      </div>

      <dl className="space-y-1.5 border-t border-white/[0.08] pt-3 text-[11px]">
        <DetailRow label="Type" value={item.weapon || item.type} />
        <DetailRow label="Exterior" value={item.wear || "No wear"} />
        <DetailRow
          label="Quality"
          value={item.quality || "Normal"}
          color={item.quality === "StatTrak™" ? "#cf6a32" : item.quality === "Souvenir" ? "#ffd700" : undefined}
        />
        <DetailRow label="Rarity" value={item.rarity || "—"} color={color} />
        <DetailRow label="Tradable" value={item.tradable ? "Yes" : "No"} />
      </dl>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onOpen3D}
          className="flex flex-1 items-center justify-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-[11px] font-bold text-cyan-300 transition-colors hover:border-cyan-400 hover:bg-cyan-500/20"
        >
          <Eye className="h-3.5 w-3.5 text-cyan-400" />
          3D VIEW
        </button>
        {item.marketable !== false && (
          <a
            href={`https://steamcommunity.com/market/listings/730/${encodeURIComponent(item.name)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-[11px] font-bold text-gray-200 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
          >
            Steam Market
            <ExternalLink className="h-3 w-3 text-gray-400" />
          </a>
        )}
      </div>
    </div>
  );
}
