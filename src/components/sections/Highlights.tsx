import type { Highlight } from "@/lib/content.server";
import { cn } from "@/lib/cn";

import { ImageSlot } from "../ImageSlot";
import { Section } from "../Section";

interface HighlightsProps {
  id: string;
  index: string;
  title: string;
  intro: string;
  items: Highlight[];
  /** "feature" = large portrait cards (martial arts), "compact" = small square grid (travel). */
  variant: "feature" | "compact";
}

/** Shared layout for the Kickboxing & Muay Thai and Travel highlight grids. */
export function Highlights({ id, index, title, intro, items, variant }: HighlightsProps) {
  const feature = variant === "feature";
  return (
    <Section id={id} index={index} title={title} intro={intro}>
      <ul
        className={cn(
          "grid gap-x-6",
          feature ? "gap-y-12 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 gap-y-10 md:grid-cols-3 lg:grid-cols-4",
        )}
      >
        {items.map((item) => (
          <li key={item.slug} className="group">
            <ImageSlot
              image={item.image.image}
              hint={item.image.hint}
              alt={item.title}
              aspect={feature ? "4 / 5" : "1 / 1"}
              sizes={feature ? "(min-width: 1024px) 24vw, (min-width: 640px) 40vw, 100vw" : "(min-width: 1024px) 17vw, (min-width: 768px) 24vw, 45vw"}
            />
            <h3 className={cn("mt-4 font-medium tracking-[-0.01em]", feature ? "text-lg" : "text-base")}>{item.title}</h3>
            {item.subtitle ? <p className="text-sm text-muted">{item.subtitle}</p> : null}
            {item.description ? <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
