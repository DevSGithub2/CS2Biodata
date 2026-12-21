// Display helpers for the Inventory tab: rarity colours, item name parts and categories.
import {
  Crosshair,
  Disc,
  Flame,
  Hand,
  Layers,
  Medal,
  Package,
  Paintbrush,
  Pin,
  Sticker,
  Swords,
  Target,
  UserCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { InventoryItem } from "@/types/player";

// Steam sends each item's rarity colour, so we use it directly (inline style) instead of
// guessing the rarity from a fixed list of colours.
const FALLBACK_RARITY_COLOR = "#b0c3d9";

export function rarityColor(item: InventoryItem): string {
  return /^#[0-9a-f]{6}$/i.test(item.rarityColor || "") ? (item.rarityColor as string) : FALLBACK_RARITY_COLOR;
}

// "#d32ce6" + alpha → "rgba(211, 44, 230, 0.12)", for soft glows behind item images.
export function rarityGlow(item: InventoryItem, alpha: number): string {
  const hex = rarityColor(item).slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Short wear labels for the small tiles.
const WEAR_SHORT: Record<string, string> = {
  "Factory New": "FN",
  "Minimal Wear": "MW",
  "Field-Tested": "FT",
  "Well-Worn": "WW",
  "Battle-Scarred": "BS",
};

export function shortWear(wear: string | null | undefined): string | null {
  return wear ? (WEAR_SHORT[wear] ?? wear) : null;
}

// "StatTrak™ AK-47 | Slate (Field-Tested)" → { title: "Slate", subtitle: "StatTrak™ AK-47" }.
// Items without "|" (medals, cases) keep their full name as the title.
export function splitItemName(item: InventoryItem): { title: string; subtitle: string | null } {
  const withoutWear = item.wear ? item.name.replace(` (${item.wear})`, "") : item.name;
  const [first, ...rest] = withoutWear.split(" | ");
  if (rest.length === 0) return { title: withoutWear, subtitle: null };
  return { title: rest.join(" | "), subtitle: first };
}

export function isStatTrak(item: InventoryItem): boolean {
  return item.quality === "StatTrak™" || (item.name || "").includes("StatTrak™");
}

export function isSouvenir(item: InventoryItem): boolean {
  return item.quality === "Souvenir" || (item.name || "").startsWith("Souvenir");
}

export interface InventoryCategory {
  id: string;
  label: string;
  icon: LucideIcon;
  count: number;
  color?: string;
}

const CATEGORY_DEFINITIONS: Omit<InventoryCategory, "count">[] = [
  { id: "all", label: "All Items", icon: Layers },
  { id: "knife", label: "Knives", icon: Swords, color: "text-[#ffd700]" },
  { id: "gloves", label: "Gloves", icon: Hand, color: "text-[#ffd700]" },
  { id: "rifle", label: "Rifles", icon: Crosshair },
  { id: "sniper", label: "Snipers", icon: Target },
  { id: "pistol", label: "Pistols", icon: Flame },
  { id: "smg", label: "SMGs", icon: Crosshair },
  { id: "heavy", label: "Shotguns & LMGs", icon: Crosshair },
  { id: "agent", label: "Agents", icon: UserCheck },
  { id: "medal", label: "Medals & Coins", icon: Medal },
  { id: "pin", label: "Pins", icon: Pin },
  { id: "case", label: "Cases", icon: Package },
  { id: "capsule", label: "Capsules", icon: Package },
  { id: "sticker", label: "Stickers", icon: Sticker },
  { id: "musickit", label: "Music Kits", icon: Disc },
  { id: "graffiti", label: "Graffiti", icon: Paintbrush },
  { id: "utility", label: "Charms & Other", icon: Wrench },
];

// Items with a type we don't list (e.g. "other") are counted under "utility".
function categoryOf(item: InventoryItem): string {
  const type = item.type || "other";
  return CATEGORY_DEFINITIONS.some((c) => c.id === type && c.id !== "all") ? type : "utility";
}

export function buildInventoryCategories(items: InventoryItem[]): InventoryCategory[] {
  const counts: Record<string, number> = Object.fromEntries(CATEGORY_DEFINITIONS.map((c) => [c.id, 0]));
  counts.all = items.length;
  for (const item of items) counts[categoryOf(item)]++;
  return CATEGORY_DEFINITIONS.map((c) => ({ ...c, count: counts[c.id] }));
}

// The rarity names present in this inventory, rarest first (items arrive sorted by rarity).
export function rarityOptions(items: InventoryItem[]): string[] {
  return [...new Set(items.map((item) => item.rarity).filter((r): r is string => Boolean(r)))];
}

export interface InventoryFilters {
  category: string;
  search: string;
  rarity: string;
  statTrakOnly: boolean;
}

export function filterInventory(items: InventoryItem[], filters: InventoryFilters): InventoryItem[] {
  const query = filters.search.trim().toLowerCase();
  return items.filter((item) => {
    if (filters.category !== "all" && categoryOf(item) !== filters.category) return false;

    if (query) {
      const searchable = [item.name, item.wear, item.nametag].map((s) => (s || "").toLowerCase());
      if (!searchable.some((s) => s.includes(query))) return false;
    }

    if (filters.statTrakOnly && !isStatTrak(item)) return false;
    if (filters.rarity !== "all" && item.rarity !== filters.rarity) return false;
    return true;
  });
}
