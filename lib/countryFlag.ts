// "ua" -> 🇺🇦. A flag emoji is the two letters of the country code written with Unicode
// "regional indicator" symbols, so no image files are needed.
const REGIONAL_INDICATOR_A = 0x1f1e6;

/** Flag emoji for a two-letter country code, or null when the code is missing or invalid. */
export function countryFlag(countryCode: string | null | undefined): string | null {
  const code = (countryCode || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  return String.fromCodePoint(...[...code].map((letter) => REGIONAL_INDICATOR_A + letter.charCodeAt(0) - 65));
}
