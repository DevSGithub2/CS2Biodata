import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

// Preview image shown when a link to the site is shared (Discord, WhatsApp, X, LinkedIn).
// Generated at build time from code, so there is no image file to keep in sync.
export const alt = `${SITE_NAME}: Counter-Strike 2 player lookup`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#04070a",
          color: "#ffffff",
          fontFamily: "monospace",
        }}
      >
        <div style={{ display: "flex", fontSize: 96, fontWeight: 900 }}>
          CS2<span style={{ color: "#22d3ee" }}>BioData</span>
        </div>
        <div style={{ display: "flex", fontSize: 40, color: "#9ca3af", marginTop: 24 }}>
          Counter-Strike 2 player lookup
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#22d3ee", marginTop: 48 }}>
          Steam profile · Premier rating · FACEIT Elo · VAC bans
        </div>
      </div>
    ),
    size
  );
}
