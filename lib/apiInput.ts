import type { NextResponse } from "next/server";
import { errorResponse } from "@/lib/apiResponse";
import { SteamIdSchema } from "@/lib/schemas";

// Reads a SteamID64 from the query string. The first of `names` that is present wins, because
// older callers use different parameter names (steamId64, steamId, ...). The value is checked
// before it is used in a database query or pasted into a Steam/FACEIT API URL.
export function readSteamIdParam(
  searchParams: URLSearchParams,
  names: string[] = ["steamId64", "steamId"]
): { steamId: string } | { response: NextResponse } {
  const raw = names.map((name) => searchParams.get(name)).find((value) => value);
  const parsed = SteamIdSchema.safeParse(raw ?? "");
  if (!parsed.success) {
    return { response: errorResponse("A valid 17-digit SteamID64 is required.", 400, "VALIDATION_ERROR") };
  }
  return { steamId: parsed.data };
}

export const GENERIC_SERVER_ERROR = "Something went wrong. Please try again.";
