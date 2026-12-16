"use client";

import Image from "next/image";
import { steamAvatarLoader } from "@/lib/steamImageLoader";

// A Steam avatar that picks Steam's own small/medium/full size (see steamAvatarLoader).
// It's a client component because next/image's `loader` is a function, and server
// components can't pass functions to client components.

interface SteamAvatarProps {
  src: string;
  alt: string;
  size: number;
  className?: string;
}

export function SteamAvatar({ src, alt, size, className }: SteamAvatarProps) {
  return <Image loader={steamAvatarLoader} src={src} alt={alt} width={size} height={size} className={className} />;
}
