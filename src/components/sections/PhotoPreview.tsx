import { ArrowRight } from "lucide-react";
import Link from "next/link";

import type { Photo } from "@/lib/content.server";

import { ImageSlot } from "../ImageSlot";
import { Section } from "../Section";

const PREVIEW_COUNT = 6;

/** Home-page teaser: the six newest album photos (empty frames until photos exist). */
export function PhotoPreview({ photos, intro }: { photos: Photo[]; intro: string }) {
  const slots = Array.from({ length: PREVIEW_COUNT }, (_, index) => photos[index] ?? null);

  return (
    <Section
      id="photography"
      index="05 — Photography"
      title="Album"
      intro={intro}
      aside={
        <Link href="/photography" className="link inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
          Open the album <ArrowRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {slots.map((photo, index) => (
          <li key={photo?.id ?? `empty-${index}`}>
            <Link href="/photography" className="group block" aria-label={photo ? `${photo.caption} — open album` : "Open album"}>
              <ImageSlot
                image={photo?.image ?? null}
                hint={photo?.hint ?? `images/gallery/photo-${String(index + 1).padStart(2, "0")}.jpg`}
                alt={photo?.caption ?? "Photo"}
                aspect="1 / 1"
                sizes="(min-width: 768px) 24vw, 45vw"
              />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
