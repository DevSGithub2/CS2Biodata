import React from "react";
import Image from "next/image";
import { Box } from "lucide-react";
import { steamItemImageLoader } from "@/lib/steamImageLoader";

// The item picture in the inspect modal, stacked in several layers to fake 3D depth.
export function InspectItemLayers({ itemIcon, itemName }: { itemIcon: string; itemName: string }) {
  if (!itemIcon) {
    return (
      <div className="flex flex-col items-center justify-center p-8 rounded-xl bg-white/[0.03] border border-white/[0.08] text-gray-500 font-mono text-xs">
        <Box className="w-10 h-10 mb-2 text-cyan-400 animate-pulse" />
        Asset Texture Unavailable
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center" style={{ transformStyle: "preserve-3d" }}>
      {/* Layered extrusion passes for realistic 3D depth. All four use the same loader and
          size, so the browser downloads the picture only once. */}
      <Image
        loader={steamItemImageLoader}
        width={540}
        height={405}
        src={itemIcon}
        alt=""
        aria-hidden="true"
        className="absolute max-w-[540px] max-h-[400px] object-contain opacity-40 blur-[1px] pointer-events-none select-none brightness-50"
        style={{ transform: "translateZ(-8px)" }}
      />
      <Image
        loader={steamItemImageLoader}
        width={540}
        height={405}
        src={itemIcon}
        alt=""
        aria-hidden="true"
        className="absolute max-w-[540px] max-h-[400px] object-contain opacity-60 pointer-events-none select-none brightness-75"
        style={{ transform: "translateZ(-4px)" }}
      />
      <Image
        loader={steamItemImageLoader}
        width={540}
        height={405}
        src={itemIcon}
        alt={itemName}
        className="max-w-[540px] max-h-[400px] object-contain pointer-events-none select-none transition-all duration-300"
        style={{
          transform: "translateZ(0px)",
          filter: "drop-shadow(0 20px 30px rgba(0,0,0,0.9)) drop-shadow(0 0 25px rgba(6,182,212,0.25)) contrast(1.1) brightness(1.05)",
        }}
      />
      <Image
        loader={steamItemImageLoader}
        width={540}
        height={405}
        src={itemIcon}
        alt=""
        aria-hidden="true"
        className="absolute max-w-[540px] max-h-[400px] object-contain opacity-40 blur-[1px] pointer-events-none select-none brightness-110"
        style={{ transform: "translateZ(4px)" }}
      />
    </div>
  );
}
