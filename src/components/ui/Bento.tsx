"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

import { clamp01, cn } from "@/lib/math";

interface GlowGroupProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  /** Distance (px) from a card at which its border starts to light up. */
  reach?: number;
}

/**
 * Tracks the pointer across a group of <BentoCard/>s and moves each card's
 * glow blob under the cursor with a transform. The blob only shows through the
 * card's 1px padding ring (and faintly through its body), producing a border
 * that lights up around the pointer — including on neighbouring cards.
 */
export function GlowGroup({ children, className, as: Tag = "div", reach = 240 }: GlowGroupProps) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const update = (clientX: number, clientY: number) => {
    const root = ref.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>("[data-glow-card]").forEach((card) => {
      const blob = card.firstElementChild as HTMLElement | null;
      if (!blob) return;
      const rect = card.getBoundingClientRect();
      const dx = Math.max(rect.left - clientX, 0, clientX - rect.right);
      const dy = Math.max(rect.top - clientY, 0, clientY - rect.bottom);
      const proximity = clamp01(1 - Math.hypot(dx, dy) / reach);
      blob.style.opacity = proximity.toFixed(3);
      if (proximity > 0) {
        blob.style.transform = `translate3d(${(clientX - rect.left).toFixed(1)}px, ${(clientY - rect.top).toFixed(1)}px, 0)`;
      }
    });
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (event.pointerType === "touch") return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => update(clientX, clientY));
  };

  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current);
    ref.current?.querySelectorAll<HTMLElement>("[data-glow-card] > .glow-blob").forEach((blob) => {
      blob.style.opacity = "0";
    });
  };

  return (
    <Tag ref={ref} className={className} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      {children}
    </Tag>
  );
}

interface BentoCardProps {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  tone?: "amber" | "titanium";
  as?: ElementType;
  [dataAttribute: `data-${string}`]: string | number | boolean | undefined;
}

export function BentoCard({
  children,
  className,
  innerClassName,
  tone = "amber",
  as: Tag = "div",
  ...rest
}: BentoCardProps) {
  return (
    <Tag className={cn("bento", className)} data-glow-card data-tone={tone} {...rest}>
      <span className="glow-blob" aria-hidden="true" />
      <div className={cn("bento-inner", innerClassName)}>{children}</div>
    </Tag>
  );
}
