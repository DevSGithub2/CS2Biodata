"use client";

// next/image that switches to a backup picture if the first one fails to load
// (for example a map thumbnail that only exists under another file name).
import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type FallbackImageProps = Omit<ImageProps, "src" | "onError"> & {
  src: string;
  fallbackSrc: string;
};

export function FallbackImage({ src, fallbackSrc, alt, ...props }: FallbackImageProps) {
  // Remember which src failed, so a new src (e.g. another match) gets a fresh try.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const currentSrc = failedSrc === src ? fallbackSrc : src;

  return <Image {...props} src={currentSrc} alt={alt} onError={() => setFailedSrc(src)} />;
}
