import type { Metadata } from "next";

type PlayerLayoutParams = { params: Promise<{ id: string }> };

// The URL segment can be a SteamID64, a vanity name or a full (encoded) profile URL.
// Show only its last part, e.g. ".../id/DevS_101" -> "DevS_101".
function getDisplayName(rawId: string): string {
  let decoded = rawId;
  try {
    decoded = decodeURIComponent(rawId);
  } catch {
    // Malformed encoding: fall back to the raw value.
  }
  return decoded.replace(/\/+$/, "").split("/").pop() || decoded;
}

// The player page is a client component, so its SEO metadata lives in this server layout.
export async function generateMetadata({ params }: PlayerLayoutParams): Promise<Metadata> {
  const { id } = await params;
  const name = getDisplayName(id);
  return {
    title: `${name}: CS2 Player Profile`,
    description: `Counter-Strike 2 profile for ${name}: Premier rating, FACEIT Elo, VAC bans, inventory and friends.`,
    // `id` arrives decoded (e.g. "https://steamcommunity.com/id/x"); re-encode it to keep the URL valid.
    alternates: { canonical: `/player/${encodeURIComponent(id)}` },
  };
}

export default function PlayerLayout({ children }: LayoutProps<"/player/[id]">) {
  return children;
}
