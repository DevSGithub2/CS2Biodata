// GET /api/inventory?steamId64=<SteamID64>
// The player's CS2 inventory from Steam Community, sorted by rarity: { success: true, data: { items } }.
// Private inventories return an empty list. 400 for an invalid SteamID.
// The Steam calls and item parsing live in lib/services/inventory.ts.
import { rateLimit } from "@/lib/rateLimit";
import { NextRequest } from "next/server";
import { successResponse, handleApiError } from "@/lib/apiResponse";
import { readSteamIdParam } from "@/lib/apiInput";
import { fetchInventoryItems } from "@/lib/services/inventory";

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "data");
  if (limited) return limited;

  const input = readSteamIdParam(req.nextUrl.searchParams, ["steamId64"]);
  if ("response" in input) return input.response;

  try {
    return successResponse({ items: await fetchInventoryItems(input.steamId) });
  } catch (err: unknown) {
    return handleApiError(err, "Inventory Error");
  }
}
