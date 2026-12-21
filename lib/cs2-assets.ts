export interface SkillGroupMeta {
  id: number;
  name: string;
  badgePath: string;
}

export const COMPETITIVE_RANKS: SkillGroupMeta[] = [
  { id: 1, name: "Silver I", badgePath: "/ranks/skillgroup1.svg" },
  { id: 2, name: "Silver II", badgePath: "/ranks/skillgroup2.svg" },
  { id: 3, name: "Silver III", badgePath: "/ranks/skillgroup3.svg" },
  { id: 4, name: "Silver IV", badgePath: "/ranks/skillgroup4.svg" },
  { id: 5, name: "Silver Elite", badgePath: "/ranks/skillgroup5.svg" },
  { id: 6, name: "Silver Elite Master", badgePath: "/ranks/skillgroup6.svg" },
  { id: 7, name: "Gold Nova I", badgePath: "/ranks/skillgroup7.svg" },
  { id: 8, name: "Gold Nova II", badgePath: "/ranks/skillgroup8.svg" },
  { id: 9, name: "Gold Nova III", badgePath: "/ranks/skillgroup9.svg" },
  { id: 10, name: "Gold Nova Master", badgePath: "/ranks/skillgroup10.svg" },
  { id: 11, name: "Master Guardian I", badgePath: "/ranks/skillgroup11.svg" },
  { id: 12, name: "Master Guardian II", badgePath: "/ranks/skillgroup12.svg" },
  { id: 13, name: "Master Guardian Elite", badgePath: "/ranks/skillgroup13.svg" },
  { id: 14, name: "Distinguished Master Guardian", badgePath: "/ranks/skillgroup14.svg" },
  { id: 15, name: "Legendary Eagle", badgePath: "/ranks/skillgroup15.svg" },
  { id: 16, name: "Legendary Eagle Master", badgePath: "/ranks/skillgroup16.svg" },
  { id: 17, name: "Supreme Master First Class", badgePath: "/ranks/skillgroup17.svg" },
  { id: 18, name: "The Global Elite", badgePath: "/ranks/skillgroup18.svg" },
];

export const OFFICIAL_SKILL_GROUPS = COMPETITIVE_RANKS;

export function getRankBadgePath(rankId: number | null | undefined): string | null {
  const id = Number(rankId);
  if (!id || id < 1 || id > 18) return null;
  return `/ranks/skillgroup${id}.svg`;
}

// textHex is a slightly lighter shade used only for text, so the rating number
// reaches WCAG AA contrast (4.5:1) on its tinted badge; colorHex stays the official
// CS2 colour for bars, borders and icons.
export function getPremierTier(rating: number | null | undefined) {
  const r = Number(rating || 0);
  if (r >= 30000) return { name: "Gold", hex: "#f0d046", colorHex: "#f0d046", textHex: "#f0d046", bg: "rgba(240,208,70,0.12)", border: "rgba(240,208,70,0.4)", badgePath: "/ranks/premier/medal.svg" };
  if (r >= 25000) return { name: "Red", hex: "#eb4b4b", colorHex: "#eb4b4b", textHex: "#eb4b4b", bg: "rgba(235,75,75,0.12)", border: "rgba(235,75,75,0.4)", badgePath: "/ranks/premier/medal.svg" };
  if (r >= 20000) return { name: "Pink", hex: "#d32ce6", colorHex: "#d32ce6", textHex: "#d639e8", bg: "rgba(211,44,230,0.12)", border: "rgba(211,44,230,0.4)", badgePath: "/ranks/premier/medal.svg" };
  if (r >= 15000) return { name: "Purple", hex: "#8847ff", colorHex: "#8847ff", textHex: "#9961ff", bg: "rgba(136,71,255,0.12)", border: "rgba(136,71,255,0.4)", badgePath: "/ranks/premier/medal.svg" };
  if (r >= 10000) return { name: "Blue", hex: "#4b69ff", colorHex: "#4b69ff", textHex: "#5d78ff", bg: "rgba(75,105,255,0.12)", border: "rgba(75,105,255,0.4)", badgePath: "/ranks/premier/medal.svg" };
  if (r >= 5000) return { name: "Light Blue", hex: "#5e98d9", colorHex: "#5e98d9", textHex: "#5e98d9", bg: "rgba(94,152,217,0.12)", border: "rgba(94,152,217,0.4)", badgePath: "/ranks/premier/medal.svg" };
  return { name: "Grey", hex: "#b0c3d9", colorHex: "#b0c3d9", textHex: "#b0c3d9", bg: "rgba(176,195,217,0.12)", border: "rgba(176,195,217,0.4)", badgePath: "/ranks/premier/medal.svg" };
}

// Lowest Elo of each FACEIT level (index 0 = level 1).
const FACEIT_LEVEL_MIN_ELO = [0, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001];

export function getFaceitLevelFromElo(elo: number | null | undefined): number {
  const e = Number(elo || 0);
  let level = 1;
  FACEIT_LEVEL_MIN_ELO.forEach((min, index) => {
    if (e >= min) level = index + 1;
  });
  return level;
}

export interface FaceitLevelRange {
  level: number;
  minElo: number;
  // Highest Elo of the level; null for level 10 (no upper limit).
  maxElo: number | null;
}

// FACEIT's official Elo range for each level 1–10, lowest first.
export function getFaceitLevelRanges(): FaceitLevelRange[] {
  return FACEIT_LEVEL_MIN_ELO.map((minElo, index) => ({
    level: index + 1,
    minElo,
    maxElo: index + 1 < FACEIT_LEVEL_MIN_ELO.length ? FACEIT_LEVEL_MIN_ELO[index + 1] - 1 : null,
  }));
}

export interface FaceitLevelProgress {
  level: number;
  // Elo needed for the next level; null at level 10 (no higher level).
  nextLevelElo: number | null;
  pointsToNext: number | null;
  // How far through the current level, 0–100.
  percent: number;
}

export function getFaceitLevelProgress(elo: number): FaceitLevelProgress {
  const level = getFaceitLevelFromElo(elo);
  if (level === 10) return { level, nextLevelElo: null, pointsToNext: null, percent: 100 };
  const floor = FACEIT_LEVEL_MIN_ELO[level - 1];
  const next = FACEIT_LEVEL_MIN_ELO[level];
  return {
    level,
    nextLevelElo: next,
    pointsToNext: next - elo,
    percent: Math.round(((elo - floor) / (next - floor)) * 100),
  };
}

export function getOfficialFaceitBadge(level: number | string | null | undefined, elo?: number | null | undefined) {
  let lvl = Number(level || 0);
  if (elo && Number(elo) > 0) {
    lvl = getFaceitLevelFromElo(Number(elo));
  } else if (lvl > 10) {
    lvl = getFaceitLevelFromElo(lvl);
  }
  lvl = Math.max(1, Math.min(10, lvl || 1));
  return {
    level: lvl,
    name: `Level ${lvl}`,
    badgePath: `/faceit/faceit${lvl}.svg`
  };
}

// Maps that have a thumbnail in public/assets/maps/. Other maps (e.g. Cobblestone) get null,
// so the UI shows a neutral box instead of requesting a missing file or another map's picture.
const MAPS_WITH_THUMBNAIL = new Set([
  "ancient", "anubis", "cache", "dust2", "inferno", "italy",
  "mirage", "nuke", "office", "overpass", "train", "vertigo",
]);

export function getMapThumbnail(mapName?: string | null): string | null {
  if (!mapName) return null;
  const key = mapName.toLowerCase().replace(/^de_/, "").replace(/^cs_/, "").replace(/\s+/g, "");
  return MAPS_WITH_THUMBNAIL.has(key) ? `/assets/maps/${key}.png` : null;
}
