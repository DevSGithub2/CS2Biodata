// next/image loaders that let Steam's own CDN resize images, instead of the Next.js
// image optimizer on our Heroku dyno. Inventory and friend lists can show hundreds of
// Steam images; resizing them on the server would cost CPU and memory on every visit.
import type { ImageLoaderProps } from "next/image";

// Item icons: steamstatic.com/economy/image/<hash> accepts a "/<w>fx<h>f" size suffix
// (fit inside that box). A 96px icon is ~8 KB instead of the ~75 KB original.
export function steamItemImageLoader({ src, width }: ImageLoaderProps): string {
  if (!src.includes("steamstatic.com/economy/image/")) return src;
  const base = src.replace(/\/\d+fx\d+f$/, "");
  return `${base}/${width}fx${width}f`;
}

// Avatars: Steam publishes each avatar in three sizes, picked by file-name suffix:
// "<hash>.jpg" (32px), "<hash>_medium.jpg" (64px) and "<hash>_full.jpg" (184px).
export function steamAvatarLoader({ src, width }: ImageLoaderProps): string {
  const match = src.match(/^(.*?)(_full|_medium)?\.jpg$/);
  if (!match || !src.includes("steamstatic.com")) return src;
  const suffix = width <= 32 ? "" : width <= 64 ? "_medium" : "_full";
  return `${match[1]}${suffix}.jpg`;
}
