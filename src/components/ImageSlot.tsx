import { ImageIcon } from "lucide-react";
import Image from "next/image";

import { cn } from "@/lib/cn";
import type { Img } from "@/lib/content.server";

interface ImageSlotProps {
  image: Img | null;
  /** Path the file should be dropped at — shown while the slot is empty. */
  hint: string;
  alt: string;
  /** CSS aspect-ratio, e.g. "4 / 5". */
  aspect?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/**
 * Fixed-ratio, 1px-framed image. When the file has not been added yet it shows
 * a quiet placeholder with the expected filename instead of a broken image.
 */
export function ImageSlot({ image, hint, alt, aspect = "4 / 3", sizes, priority = false, className }: ImageSlotProps) {
  return (
    <div
      className={cn("relative overflow-hidden border border-line bg-surface", className)}
      style={{ aspectRatio: aspect }}
    >
      {image ? (
        <Image
          src={image.src}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover transition-transform duration-700 ease-out-quint group-hover:scale-[1.02]"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
          <ImageIcon size={18} strokeWidth={1.5} className="text-faint" aria-hidden="true" />
          <span className="sr-only">{alt} — image not added yet.</span>
          <span className="label max-w-full break-all !text-[0.625rem] !normal-case !tracking-normal text-faint" aria-hidden="true">
            {hint}
          </span>
        </div>
      )}
    </div>
  );
}
