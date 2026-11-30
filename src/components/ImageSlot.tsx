import { ImagePlus } from "lucide-react";
import Image from "next/image";

import type { Img } from "@/lib/content.server";
import { cn } from "@/lib/math";

interface ImageSlotProps {
  image: Img | null;
  /** Path the file should be dropped at — shown while the slot is empty. */
  hint: string;
  alt: string;
  /** CSS aspect-ratio, e.g. "4 / 5". Omit when the parent sizes the slot. */
  aspect?: string;
  sizes: string;
  priority?: boolean;
  /** Short mono tag in the top-left corner (e.g. "FIG. 02"). */
  tag?: string;
  className?: string;
}

/**
 * HUD-framed image: a real photo when the file exists, otherwise a blueprint
 * placeholder with crop marks and the exact path to add the file at.
 */
export function ImageSlot({ image, hint, alt, aspect, sizes, priority = false, tag, className }: ImageSlotProps) {
  return (
    <div
      className={cn("group/slot relative overflow-hidden rounded-lg border border-titanium/10 bg-ink", className)}
      style={aspect ? { aspectRatio: aspect } : undefined}
    >
      {image ? (
        <Image
          src={image.src}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover transition-transform duration-[1100ms] ease-expo group-hover:scale-[1.04]"
        />
      ) : (
        <div className="bp-grid-dim absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center">
          <span className="pointer-events-none absolute inset-3 border border-dashed border-titanium/10" aria-hidden="true" />
          {/* crop marks */}
          <span className="absolute left-2 top-2 h-3 w-3 border-l border-t border-amber/60" aria-hidden="true" />
          <span className="absolute right-2 top-2 h-3 w-3 border-r border-t border-amber/60" aria-hidden="true" />
          <span className="absolute bottom-2 left-2 h-3 w-3 border-b border-l border-amber/60" aria-hidden="true" />
          <span className="absolute bottom-2 right-2 h-3 w-3 border-b border-r border-amber/60" aria-hidden="true" />
          <ImagePlus size={18} strokeWidth={1.5} className="relative text-amber" aria-hidden="true" />
          <span className="telemetry relative text-ash">Add photo</span>
          <span className="relative max-w-full break-all font-mono text-[0.625rem] leading-snug text-fog" aria-hidden="true">
            {hint}
          </span>
          <span className="sr-only">{alt} — image not added yet.</span>
        </div>
      )}
      {tag ? (
        <span className="telemetry absolute left-2.5 top-2.5 z-[1] bg-obsidian/80 px-2 py-1 text-[0.6rem] text-fog backdrop-blur">
          {tag}
        </span>
      ) : null}
    </div>
  );
}
