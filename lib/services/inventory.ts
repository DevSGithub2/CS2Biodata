import type {
  SteamInventoryAsset,
  SteamInventoryDescription,
  SteamInventoryPage,
  SteamInventoryTag,
} from "@/types/steam-api";

// Two inventory views live here:
// - fetchCS2Inventory: first 100 assets for the player audit (prices, totals).
// - fetchInventoryItems: the full inventory for the Inventory tab (/api/inventory).
// They use different category names; merging them would change what the UI shows.

const STEAM_CDN = "https://community.cloudflare.steamstatic.com/economy/image/";

// Audit view: first 100 assets with prices added later by lib/services/pricing.ts.
export async function fetchCS2Inventory(steamId64: string) {
  try {
    const res = await fetch(`https://steamcommunity.com/inventory/${steamId64}/730/2?l=english&count=100`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      },
      next: { revalidate: 600 }
    });

    if (!res.ok) return { totalItems: 0, items: [] };

    const data: SteamInventoryPage = await res.json();
    if (!data.assets || !data.descriptions) return { totalItems: 0, items: [] };

    const descMap = new Map<string, SteamInventoryDescription>();
    data.descriptions.forEach((d) => descMap.set(`${d.classid}_${d.instanceid}`, d));

    const items = data.assets.map((asset: SteamInventoryAsset) => {
      const desc: Partial<SteamInventoryDescription> = descMap.get(`${asset.classid}_${asset.instanceid}`) || {};
      const name = desc.market_name || desc.name || "Unknown Asset";
      const typeStr = (desc.type || "").toLowerCase();
      const lower = name.toLowerCase();

      // Granular category resolution
      let category = "other";
      if (lower.includes("knife") || lower.includes("bayonet") || lower.includes("karambit") || lower.includes("butterfly") || lower.includes("talon") || lower.includes("skeleton") || lower.includes("kukri") || lower.includes("stiletto") || typeStr.includes("knife")) {
        category = "knives";
      } else if (lower.includes("gloves") || lower.includes("hand wraps") || typeStr.includes("gloves")) {
        category = "gloves";
      } else if (lower.includes("awp") || lower.includes("ssg 08") || lower.includes("scar-20") || lower.includes("g3sg1") || typeStr.includes("sniper rifle")) {
        category = "snipers";
      } else if (lower.includes("ak-47") || lower.includes("m4a4") || lower.includes("m4a1-s") || lower.includes("galil") || lower.includes("famas") || lower.includes("sg 553") || lower.includes("aug")) {
        category = "rifles";
      } else if (lower.includes("usp-s") || lower.includes("glock-18") || lower.includes("desert eagle") || lower.includes("p250") || lower.includes("five-seven") || lower.includes("cz75") || lower.includes("dual berettas") || lower.includes("tec-9") || lower.includes("r8 revolver") || lower.includes("p2000") || typeStr.includes("pistol")) {
        category = "pistols";
      } else if (lower.includes("mac-10") || lower.includes("mp9") || lower.includes("mp7") || lower.includes("mp5-sd") || lower.includes("ump-45") || lower.includes("p90") || lower.includes("pp-bizon") || typeStr.includes("smg")) {
        category = "smgs";
      } else if (typeStr.includes("agent") || lower.includes("elite crew") || lower.includes("prof. shahmat")) {
        category = "agents";
      } else if (typeStr.includes("collectible") || typeStr.includes("medal") || lower.includes("coin") || lower.includes("pin") || lower.includes("badge")) {
        category = "collectibles";
      } else if (typeStr.includes("music kit")) {
        category = "music_kits";
      } else if (typeStr.includes("container") || lower.includes("case") || lower.includes("capsule") || lower.includes("pack")) {
        category = "containers";
      }

      // Reconstruct Inspect Link if available
      let inspectLink: string | null = null;
      if (desc.actions && desc.actions[0] && desc.actions[0].link) {
        inspectLink = desc.actions[0].link
          .replace("%owner_steamid%", steamId64)
          .replace("%assetid%", asset.assetid);
      }

      return {
        assetId: asset.assetid,
        name,
        category,
        rarity: desc.type || "Mil-Spec Grade",
        rarityColor: desc.name_color || "4b69ff",
        image: desc.icon_url ? `${STEAM_CDN}${desc.icon_url}` : null,
        tradable: Boolean(desc.tradable),
        inspectLink
      };
    });

    return {
      totalItems: items.length,
      items
    };
  } catch {
    return { totalItems: 0, items: [] };
  }
}

// ---------------------------------------------------------------------------
// Inventory tab
// ---------------------------------------------------------------------------

// Steam pages large inventories; 15 pages of 2000 covers any realistic inventory while
// putting a hard limit on requests per lookup.
const MAX_INVENTORY_PAGES = 15;

// Steam rarity colours (from the item's "Rarity" tag) ranked for sorting, rarest first.
const RARITY_WEIGHT: Record<string, number> = {
  ffd700: 700,
  e4ae39: 650,
  eb4b4b: 500,
  d32ce6: 400,
  "8847ff": 300,
  "4b69ff": 200,
  "5e98d9": 100,
  b0c3d9: 50,
};

export interface InventoryItem {
  id: string;
  name: string;
  type: string;
  weapon: string;
  // Steam's exterior ("Field-Tested"), or null for items without wear (medals, music kits...).
  wear: string | null;
  // Steam's own rarity name ("Classified", "Extraordinary", "High Grade"...).
  rarity: string | null;
  // "StatTrak™", "Souvenir", ... ; null for normal items.
  quality: string | null;
  icon: string;
  rarityColor: string;
  rarityScore: number;
  nametag: string | null;
  stickers: string | null;
  tradable: boolean;
  marketable: boolean;
}

const includesAny = (text: string, words: string[]): boolean => words.some((word) => text.includes(word));

// Steam's item type (tag "Type", internal name lowercased) → Inventory tab category.
// Checked in order: "sniperrifle" must match before "rifle".
const TYPE_TAG_CATEGORIES: [string, string][] = [
  ["knife", "knife"],
  ["type_hands", "gloves"],
  ["sniperrifle", "sniper"],
  ["rifle", "rifle"],
  ["pistol", "pistol"],
  ["smg", "smg"],
  ["shotgun", "heavy"],
  ["machinegun", "heavy"],
  ["customplayer", "agent"],
  ["weaponcase", "case"],
  ["musickit", "musickit"],
  ["spray", "graffiti"],
  ["tool_sticker", "sticker"],
  ["tool_keychain", "utility"],
  ["tool_patch", "utility"],
  ["c4", "utility"],
];

/** Inventory tab category ("knife", "rifle", "case", ...) from Steam's type tag and the item name. */
export function classifyInventoryItem(typeTag: string, lowerName: string): string {
  // Collectibles are medals, coins and pins; only the name tells pins apart.
  if (typeTag.includes("collectible")) return lowerName.includes("pin") ? "pin" : "medal";
  const fromTypeTag = TYPE_TAG_CATEGORIES.find(([tag]) => typeTag.includes(tag));
  if (fromTypeTag) return fromTypeTag[1];

  // Fallback for responses without a type tag: guess from the name.
  if (typeTag.includes("knife") || includesAny(lowerName, ["knife", "bayonet", "karambit", "daggers"])) return "knife";
  if (typeTag.includes("gloves") || includesAny(lowerName, ["gloves", "wraps"])) return "gloves";
  if (includesAny(lowerName, ["awp", "ssg 08", "scar-20", "g3sg1"])) return "sniper";
  if (includesAny(lowerName, ["ak-47", "m4a4", "m4a1-s", "galil", "famas", "aug", "sg 553"])) return "rifle";
  if (
    includesAny(lowerName, [
      "usp-s", "glock", "desert eagle", "p250", "five-seven", "tec-9", "cz75", "dual berettas", "r8 revolver", "p2000",
    ])
  ) {
    return "pistol";
  }
  if (includesAny(lowerName, ["mp9", "mac-10", "mp7", "ump-45", "p90", "pp-bizon"])) return "smg";
  if (includesAny(lowerName, ["nova", "xm1014", "mag-7", "sawed-off", "m249", "negev"])) return "heavy";
  if (typeTag.includes("customplayer") || includesAny(lowerName, ["agent", "crew", "operator"])) return "agent";
  if (includesAny(lowerName, ["service medal", "veteran coin", "badge", "birthday coin"])) return "medal";
  if (lowerName.includes("pin")) return "pin";
  if (includesAny(lowerName, ["case", "package", "souvenir"])) return "case";
  if (lowerName.includes("capsule")) return "capsule";
  if (lowerName.includes("music kit")) return "musickit";
  if (lowerName.includes("graffiti")) return "graffiti";
  if (includesAny(lowerName, ["charm", "detachment", "tool", "patch", "explosive"])) return "utility";
  return "other";
}

/** One Inventory tab row from a Steam item description. */
export function toInventoryItem(desc: SteamInventoryDescription): InventoryItem {
  const tags: SteamInventoryTag[] = desc.tags || [];
  const findTag = (category: string) => tags.find((t) => t.category === category);
  const tagValue = (category: string): string | null => {
    const tag = findTag(category);
    return tag?.localized_tag_name || tag?.name || null;
  };
  const typeTag = findTag("Type")?.internal_name?.toLowerCase() || "";
  const rarityColor = (findTag("Rarity")?.color || "b0c3d9").toLowerCase();
  const marketName = desc.market_name || desc.name || "CS2 Item";
  const category = classifyInventoryItem(typeTag, marketName.toLowerCase());

  // Steam only exposes a custom name tag inside the item's "fraud warning" text.
  const nametagMatch = (desc.fraudwarnings?.[0] || "").match(/Name Tag:\s*''([^']+)''/);

  // Sticker names arrive as an HTML snippet; keep only the text.
  const stickerDesc = desc.descriptions?.find((d) => d.value?.includes("sticker_info") || d.value?.includes("Sticker:"));
  const stickers = stickerDesc ? stickerDesc.value.replace(/<[^>]*>?/gm, "").replace("Sticker: ", "") : null;

  const iconPath = desc.icon_url_large || desc.icon_url || "";
  const icon = iconPath ? (iconPath.startsWith("http") ? iconPath : `${STEAM_CDN}${iconPath}`) : "";

  // Knives and gloves always sort first, whatever their rarity colour says.
  let rarityScore = RARITY_WEIGHT[rarityColor] || 0;
  if (category === "knife") rarityScore = 1200;
  else if (category === "gloves") rarityScore = 1100;
  else if (category === "medal" || category === "pin") rarityScore = 150;

  const exterior = tagValue("Exterior");
  const quality = tagValue("Quality");

  return {
    id: `${desc.classid}_${desc.instanceid}`,
    name: marketName,
    type: category,
    weapon: tagValue("Weapon") || tagValue("Type") || category,
    // "Not Painted" (default C4, vanilla knives) is Steam's way of saying "no wear".
    wear: exterior && exterior !== "Not Painted" ? exterior : null,
    rarity: tagValue("Rarity"),
    quality: quality && quality !== "Normal" ? quality : null,
    icon,
    rarityColor: `#${rarityColor}`,
    rarityScore,
    nametag: nametagMatch ? nametagMatch[1] : null,
    stickers,
    tradable: desc.tradable === 1,
    marketable: desc.marketable === 1,
  };
}

// All item descriptions of a CS2 inventory, following Steam's pagination.
// A failed page (private inventory, Steam busy) ends the walk with what was collected so far.
async function fetchAllInventoryDescriptions(steamId64: string): Promise<SteamInventoryDescription[]> {
  let descriptions: SteamInventoryDescription[] = [];
  let startAssetId: string | null = null;

  for (let page = 0; page < MAX_INVENTORY_PAGES; page++) {
    const url = new URL(`https://steamcommunity.com/inventory/${steamId64}/730/2?l=english&count=2000`);
    if (startAssetId) url.searchParams.set("start_assetid", startAssetId);

    const res = await fetch(url.toString(), {
      // Steam Community rejects some requests without a browser-like User-Agent.
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
      next: { revalidate: 300 },
    });
    if (!res.ok) break;

    const json: SteamInventoryPage = await res.json();
    if (Array.isArray(json?.descriptions)) descriptions = descriptions.concat(json.descriptions);

    if (!(json?.more_items && json?.last_assetid)) break;
    startAssetId = json.last_assetid;
  }
  return descriptions;
}

/** The Inventory tab's items: one row per distinct item, rarest first. Private inventories give []. */
export async function fetchInventoryItems(steamId64: string): Promise<InventoryItem[]> {
  const descriptions = await fetchAllInventoryDescriptions(steamId64);

  // Steam sends one description per item type; identical items share classid + instanceid.
  const seen = new Set<string>();
  const unique = descriptions.filter((desc) => {
    const key = `${desc.classid}_${desc.instanceid}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return unique.map(toInventoryItem).sort((a, b) => b.rarityScore - a.rarityScore);
}
