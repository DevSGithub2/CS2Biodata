"use client";

// Inventory tab: loads the player's CS2 inventory once, then lets the user filter it
// by category, text, rarity and StatTrak, inspect an item, and open the 3D viewer.
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import type { InventoryItem } from "@/types/player";
import { fetchApi } from "@/lib/fetchApi";
import { buildInventoryCategories, filterInventory, rarityOptions } from "@/components/player/inventoryStyles";
import { InventoryItemCard } from "@/components/player/InventoryItemCard";
import { InventoryItemPanel } from "@/components/player/InventoryItemPanel";

// The inspect modal is only needed after a click, so its code (three.js) is split into a
// separate chunk and downloaded on demand instead of with the player page.
const Inspect3DModal = dynamic(
  () => import("@/components/player/Inspect3DModal").then((mod) => mod.Inspect3DModal),
  { ssr: false }
);

const scrollbarStyle = {
  scrollbarWidth: "thin",
  scrollbarColor: "rgba(0, 229, 255, 0.3) rgba(255, 255, 255, 0.02)",
} as const;

function isSameItem(a: InventoryItem | null, b: InventoryItem): boolean {
  return a?.id === b.id || a?.name === b.name;
}

export function InventoryTab({ steamId64 }: { steamId64: string }) {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [is3DModalOpen, setIs3DModalOpen] = useState(false);

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [rarity, setRarity] = useState("all");
  const [statTrakOnly, setStatTrakOnly] = useState(false);

  useEffect(() => {
    if (!steamId64) return;
    fetchApi<{ items: InventoryItem[] }>(`/api/inventory?steamId64=${steamId64}`)
      .then(({ items: list }) => {
        setInventory(list);
        // Show the most valuable item (the API sorts by rarity) in the panel straight away.
        if (list.length > 0) setSelectedItem((current) => current ?? list[0]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [steamId64]);

  const categories = useMemo(() => buildInventoryCategories(inventory), [inventory]);
  const rarities = useMemo(() => rarityOptions(inventory), [inventory]);
  const filteredInventory = useMemo(
    () => filterInventory(inventory, { category, search, rarity, statTrakOnly }),
    [inventory, category, search, rarity, statTrakOnly]
  );

  function selectCategory(categoryId: string) {
    setCategory(categoryId);
    const [firstMatch] = filterInventory(inventory, { category: categoryId, search: "", rarity: "all", statTrakOnly: false });
    if (firstMatch) setSelectedItem(firstMatch);
  }

  return (
    <div className="rounded-lg bg-[#060a10]/95 border border-white/[0.08] p-4 lg:p-5 space-y-4 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-black text-white uppercase tracking-wider">CS2 Inventory</h3>
          <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-[10px] text-cyan-300 font-bold">
            {filteredInventory.length === inventory.length
              ? `${inventory.length} ITEMS`
              : `${filteredInventory.length} / ${inventory.length} ITEMS`}
          </span>
        </div>
        <p className="text-[11px] text-gray-500">Live from Steam · public inventory only</p>
      </div>

      {/* Wraps onto a second line instead of hiding categories off-screen. */}
      <div className="flex flex-wrap items-center gap-1.5">
        {categories
          .filter((cat) => cat.id === "all" || cat.count > 0)
          .map((cat) => {
            const Icon = cat.icon;
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => selectCategory(cat.id)}
                aria-pressed={isSelected}
                className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-bold uppercase transition-colors whitespace-nowrap select-none ${
                  isSelected
                    ? "bg-cyan-500/15 border-cyan-400 text-white shadow-[0_0_12px_rgba(0,255,204,0.2)]"
                    : "bg-[#090e17] border-white/[0.08] text-gray-400 hover:text-gray-200 hover:border-white/20"
                }`}
              >
                <Icon className={`w-3 h-3 ${isSelected ? "text-cyan-400" : cat.color || "text-gray-500 group-hover:text-gray-300"}`} />
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-bold ${
                    isSelected ? "bg-cyan-400/20 text-cyan-300 border border-cyan-400/40" : "bg-white/[0.04] text-gray-500"
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#080d15] p-2.5 rounded-md border border-white/[0.06]">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Filter inventory by skin name, wear or name tag"
            placeholder="Filter by skin name, wear, or nametag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded bg-black/50 border border-white/[0.08] focus:border-cyan-400 text-xs text-gray-200 placeholder-gray-500 focus:outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setStatTrakOnly(!statTrakOnly)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-black uppercase border transition-all ${
              statTrakOnly
                ? "bg-[#cf6a32]/20 border-[#cf6a32] text-[#cf6a32] shadow-[0_0_10px_rgba(207,106,50,0.3)]"
                : "bg-black/30 border-white/[0.08] text-gray-400 hover:text-white"
            }`}
          >
            <Sparkles className="w-3 h-3 text-[#cf6a32]" />
            <span>StatTrak™ Only</span>
          </button>

          <select
            aria-label="Filter inventory by rarity"
            value={rarity}
            onChange={(e) => setRarity(e.target.value)}
            className="px-2.5 py-1.5 rounded bg-black/50 border border-white/[0.08] focus:border-cyan-400 text-xs text-gray-300 focus:outline-none cursor-pointer"
          >
            <option value="all">All rarities</option>
            {rarities.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-cyan-400">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span className="text-xs tracking-widest uppercase">Streaming CS2 inventory pipeline...</span>
        </div>
      ) : filteredInventory.length === 0 ? (
        <div className="py-20 text-center text-gray-500 text-xs">No items match the selected category or filter criteria.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
          <div
            className="grid grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-1.5 sm:gap-2 max-h-[640px] overflow-y-auto pr-1.5 content-start"
            style={scrollbarStyle}
          >
            {filteredInventory.map((item) => (
              <InventoryItemCard
                key={item.id}
                item={item}
                isSelected={isSameItem(selectedItem, item)}
                onSelect={() => setSelectedItem(item)}
              />
            ))}
          </div>

          <div className="lg:sticky lg:top-24 rounded-lg bg-[#090d15] border border-white/[0.1] p-4 shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
            <InventoryItemPanel item={selectedItem} onOpen3D={() => setIs3DModalOpen(true)} />
          </div>
        </div>
      )}

      {/* Rendered only while open so the three.js chunk loads on the first click */}
      {is3DModalOpen && selectedItem && (
        <Inspect3DModal
          item={{ ...selectedItem, icon: selectedItem.icon || "" }}
          isOpen={is3DModalOpen}
          onClose={() => setIs3DModalOpen(false)}
        />
      )}
    </div>
  );
}
