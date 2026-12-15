// Display helpers for the Inventory tab: Valve rarity colours and item categories.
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
  Swords,
  Target,
  UserCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { InventoryItem } from "@/types/player";

export interface RarityStyle {
  bar: string;
  border: string;
  glow: string;
  name: string;
  label: string;
  bgGlow: string;
}

// Tailwind needs full class names written out (it can't build "bg-[#" + hex + "]" at runtime),
// so each rarity has its own literal set of classes.
export function getRarityStyle(color?: string): RarityStyle {
  const hex = (color || "").replace("#", "").toLowerCase();

  if (hex === "ffd700" || hex === "e4ae39" || hex.includes("ffd")) {
    return {
      bar: "bg-[#ffd700]",
      border: "hover:border-[#ffd700]",
      glow: "hover:shadow-[0_0_16px_rgba(255,215,0,0.25)]",
      name: "text-[#ffd700]",
      label: "Extraordinary",
      bgGlow: "rgba(255, 215, 0, 0.08)",
    };
  }
  if (hex === "eb4b4b" || hex.includes("eb4")) {
    return {
      bar: "bg-[#eb4b4b]",
      border: "hover:border-[#eb4b4b]",
      glow: "hover:shadow-[0_0_16px_rgba(235,75,75,0.25)]",
      name: "text-[#eb4b4b]",
      label: "Covert",
      bgGlow: "rgba(235, 75, 75, 0.08)",
    };
  }
  if (hex === "d32ce6" || hex.includes("d32")) {
    return {
      bar: "bg-[#d32ce6]",
      border: "hover:border-[#d32ce6]",
      glow: "hover:shadow-[0_0_16px_rgba(211,44,230,0.25)]",
      name: "text-[#d32ce6]",
      label: "Classified",
      bgGlow: "rgba(211, 44, 230, 0.08)",
    };
  }
  if (hex === "8847ff" || hex.includes("884")) {
    return {
      bar: "bg-[#8847ff]",
      border: "hover:border-[#8847ff]",
      glow: "hover:shadow-[0_0_16px_rgba(136,71,255,0.25)]",
      name: "text-[#8847ff]",
      label: "Restricted",
      bgGlow: "rgba(136, 71, 255, 0.08)",
    };
  }
  if (hex === "4b69ff" || hex.includes("4b6")) {
    return {
      bar: "bg-[#4b69ff]",
      border: "hover:border-[#4b69ff]",
      glow: "hover:shadow-[0_0_16px_rgba(75,105,255,0.25)]",
      name: "text-[#5e7eff]",
      label: "Mil-Spec Grade",
      bgGlow: "rgba(75, 105, 255, 0.08)",
    };
  }
  if (hex === "5e98d9") {
    return {
      bar: "bg-[#5e98d9]",
      border: "hover:border-[#5e98d9]",
      glow: "hover:shadow-[0_0_16px_rgba(94,152,217,0.25)]",
      name: "text-[#5e98d9]",
      label: "Industrial Grade",
      bgGlow: "rgba(94, 152, 217, 0.08)",
    };
  }

  return {
    bar: "bg-[#b0c3d9]",
    border: "hover:border-[#b0c3d9]",
    glow: "",
    name: "text-[#b0c3d9]",
    label: "Consumer Grade",
    bgGlow: "rgba(176, 195, 217, 0.05)",
  };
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
  { id: "medal", label: "Service Medals", icon: Medal },
  { id: "pin", label: "Collectible Pins", icon: Pin },
  { id: "case", label: "Weapon Cases", icon: Package },
  { id: "capsule", label: "Sticker Capsules", icon: Package },
  { id: "musickit", label: "Music Kits", icon: Disc },
  { id: "graffiti", label: "Graffiti", icon: Paintbrush },
  { id: "utility", label: "Utilities & Charms", icon: Wrench },
];

// Items with a type we don't list (e.g. "other") are counted under "utility".
export function buildInventoryCategories(items: InventoryItem[]): InventoryCategory[] {
  const counts: Record<string, number> = Object.fromEntries(CATEGORY_DEFINITIONS.map((c) => [c.id, 0]));
  counts.all = items.length;
  for (const item of items) {
    const type = item.type || "other";
    if (type !== "all" && counts[type] !== undefined) counts[type]++;
    else counts.utility++;
  }
  return CATEGORY_DEFINITIONS.map((c) => ({ ...c, count: counts[c.id] }));
}

const RARITY_FILTER_HEXES: Record<string, string[]> = {
  gold: ["ffd700", "e4ae39"],
  covert: ["eb4b4b"],
  classified: ["d32ce6"],
  restricted: ["8847ff"],
  milspec: ["4b69ff"],
};

export interface InventoryFilters {
  category: string;
  search: string;
  rarity: string;
  statTrakOnly: boolean;
}

export function isStatTrak(item: InventoryItem): boolean {
  return (item.name || "").includes("StatTrak™");
}

export function filterInventory(items: InventoryItem[], filters: InventoryFilters): InventoryItem[] {
  const query = filters.search.trim().toLowerCase();
  return items.filter((item) => {
    if (filters.category !== "all" && item.type !== filters.category) return false;

    if (query) {
      const searchable = [item.name, item.wear, item.nametag].map((s) => (s || "").toLowerCase());
      if (!searchable.some((s) => s.includes(query))) return false;
    }

    if (filters.statTrakOnly && !isStatTrak(item)) return false;

    const allowedHexes = RARITY_FILTER_HEXES[filters.rarity];
    if (allowedHexes) {
      const hex = (item.rarityColor || "").replace("#", "").toLowerCase();
      if (!allowedHexes.includes(hex)) return false;
    }
    return true;
  });
}
