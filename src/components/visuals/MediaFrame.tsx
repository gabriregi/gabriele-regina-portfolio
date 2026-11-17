import Image from "next/image";

import type { ResolvedMedia } from "@/data/MEDIA_MANIFEST";
import { cn } from "@/lib/math";

import { ProceduralVisual } from "./ProceduralVisual";

interface MediaFrameProps {
  item: ResolvedMedia;
  /** `sizes` hint for next/image when a real photo is present. */
  sizes: string;
  className?: string;
  /** Load eagerly (above-the-fold / lightbox). */
  eager?: boolean;
  /** How a real photo fills the frame. */
  fit?: "cover" | "contain";
}

/**
 * One media slot: the real photo when it exists in /public/media, otherwise
 * the seeded procedural placeholder. Fills its (positioned) parent.
 */
export function MediaFrame({ item, sizes, className, eager = false, fit = "cover" }: MediaFrameProps) {
  if (item.photo) {
    return (
      <Image
        src={item.photo}
        alt={item.caption ? `${item.title} — ${item.caption}` : item.title}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        className={cn(fit === "cover" ? "object-cover" : "object-contain", className)}
      />
    );
  }
  return (
    <ProceduralVisual
      kind={item.fallback}
      seed={item.id}
      aspect={item.aspect}
      title={item.title}
      className={cn("absolute inset-0", className)}
    />
  );
}
