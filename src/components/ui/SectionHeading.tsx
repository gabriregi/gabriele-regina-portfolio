"use client";

import { useRef } from "react";

import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/math";

import { SplitChars } from "./SplitChars";
import { TitleBlock } from "./TitleBlock";

interface SectionHeadingProps {
  section: string;
  /** Headline lines — each line reveals character by character. */
  lines: readonly string[];
  /** Index of the line rendered as outlined (stroke-only) type. */
  outlineLine?: number;
  intro?: string;
  className?: string;
  align?: "left" | "center";
  size?: "lg" | "xl";
  /** Disable the built-in scroll trigger (parent choreographs `.sh-*` itself). */
  manual?: boolean;
  /** Extra classes for the <h2> (e.g. a custom fluid font size). */
  titleClassName?: string;
  id?: string;
}

const SIZE: Record<NonNullable<SectionHeadingProps["size"]>, string> = {
  // Syne ExtraBold is ~1.05em per capital: sizes are tuned so the longest
  // unbreakable word ("ENGINEERING", "COORDINATES") still fits a 320px phone.
  lg: "text-[clamp(1.4rem,7.3vw,5.75rem)]",
  xl: "text-[clamp(1.6rem,8.6vw,8rem)]",
};

/**
 * Title block + kinetic headline used at the top of every section.
 * Reveal: the title block wipes in with clip-path, then each character rises
 * out of its word mask with a staggered expo ease.
 */
export function SectionHeading({
  section,
  lines,
  outlineLine,
  intro,
  className,
  align = "left",
  size = "lg",
  manual = false,
  titleClassName,
  id,
}: SectionHeadingProps) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (manual) return;
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: root.current, start: "top 82%", once: true },
        });
        tl.fromTo(
          ".sh-block",
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: EASE.inOut },
        )
          .from(
            ".split-char",
            { yPercent: 118, rotate: 5, duration: 1, ease: EASE.out, stagger: 0.018 },
            0.15,
          );
        if (intro) tl.from(".sh-intro", { opacity: 0, y: 18, duration: 0.9 }, 0.55);
      });

      mm.add(MQ.reduced, () => {
        gsap.from(root.current, {
          opacity: 0,
          duration: 0.6,
          scrollTrigger: { trigger: root.current, start: "top 85%", once: true },
        });
      });
    },
    { scope: root, dependencies: [manual, Boolean(intro)] },
  );

  return (
    <div ref={root} className={cn(align === "center" && "flex flex-col items-center text-center", className)}>
      <TitleBlock section={section} className="sh-block" />
      <h2
        id={id}
        className={cn(
          "sh-title mt-6 font-display font-extrabold uppercase leading-[0.9] tracking-[-0.035em] text-titanium",
          SIZE[size],
          titleClassName,
        )}
      >
        {lines.map((line, index) => (
          <span key={line} className="block">
            <SplitChars text={line} className={index === outlineLine ? "text-outline" : undefined} />
          </span>
        ))}
      </h2>
      {intro ? (
        <p className="sh-intro mt-6 max-w-[54ch] text-[15px] leading-relaxed text-fog md:text-base">{intro}</p>
      ) : null}
    </div>
  );
}
