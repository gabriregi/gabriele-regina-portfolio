"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { gsap, MQ } from "@/lib/gsap";
import { cn, stepSpring, type Spring } from "@/lib/math";

type Variant = "primary" | "glass" | "outline" | "dark" | "ghost";

const VARIANT_CLASS: Record<Variant, string> = {
  primary:
    "bg-amber text-obsidian font-semibold shadow-[0_0_0_1px_rgb(var(--c-amber)/0.6),0_18px_50px_-18px_rgb(var(--c-amber)/0.75)]",
  glass:
    "border border-titanium/15 bg-titanium/[0.045] text-titanium backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
  outline: "border border-titanium/15 text-titanium",
  dark: "bg-obsidian text-titanium border border-obsidian",
  ghost: "text-fog hover:text-titanium",
};

interface CommonProps {
  children: ReactNode;
  variant?: Variant;
  className?: string;
  innerClassName?: string;
  /** Label shown next to the telemetry cursor while hovering. */
  cursorLabel?: string;
  /** Pull strength (fraction of the pointer offset). */
  strength?: number;
  "aria-label"?: string;
}

interface AnchorProps extends CommonProps {
  href: string;
  external?: boolean;
  download?: boolean | string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

interface ButtonProps extends CommonProps {
  href?: undefined;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  "aria-pressed"?: boolean;
}

export type MagneticButtonProps = AnchorProps | ButtonProps;

/**
 * Attaches spring-driven magnetic attraction to an element (fine pointers only).
 * The element itself and its `[data-magnetic-inner]` child are displaced with
 * transforms; the hover glow follows the pointer inside the button.
 */
function useMagnetic<T extends HTMLElement>(strength: number) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia(MQ.fine).matches) return;
    if (window.matchMedia(MQ.reduced).matches) return;

    const inner = el.querySelector<HTMLElement>("[data-magnetic-inner]");
    const glow = el.querySelector<HTMLElement>(".mag-glow");
    const sx: Spring = { x: 0, v: 0, target: 0 };
    const sy: Spring = { x: 0, v: 0, target: 0 };
    let running = false;

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 1 / 30);
      stepSpring(sx, 170, 13, dt);
      stepSpring(sy, 170, 13, dt);
      el.style.transform = `translate3d(${sx.x.toFixed(2)}px, ${sy.x.toFixed(2)}px, 0)`;
      if (inner) inner.style.transform = `translate3d(${(sx.x * 0.45).toFixed(2)}px, ${(sy.x * 0.45).toFixed(2)}px, 0)`;

      const settled =
        sx.target === 0 &&
        sy.target === 0 &&
        Math.abs(sx.x) < 0.05 &&
        Math.abs(sy.x) < 0.05 &&
        Math.abs(sx.v) < 0.05 &&
        Math.abs(sy.v) < 0.05;
      if (settled) {
        el.style.transform = "";
        if (inner) inner.style.transform = "";
        gsap.ticker.remove(tick);
        running = false;
      }
    };

    const start = () => {
      if (running) return;
      running = true;
      gsap.ticker.add(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      // Rect includes the current displacement — remove it to get the rest centre.
      const cx = rect.left - sx.x + rect.width / 2;
      const cy = rect.top - sy.x + rect.height / 2;
      sx.target = (event.clientX - cx) * strength;
      sy.target = (event.clientY - cy) * strength;
      if (glow) {
        glow.style.transform = `translate3d(${(event.clientX - rect.left).toFixed(1)}px, ${(event.clientY - rect.top).toFixed(1)}px, 0)`;
      }
      start();
    };

    const onLeave = () => {
      sx.target = 0;
      sy.target = 0;
      start();
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(tick);
      el.style.transform = "";
      if (inner) inner.style.transform = "";
    };
  }, [strength]);

  return ref;
}

const BASE_CLASS =
  "mag-btn group h-12 rounded-full px-6 font-mono text-[11px] uppercase tracking-[0.16em] leading-none";

export function MagneticButton(props: MagneticButtonProps) {
  const { children, variant = "glass", className, innerClassName, cursorLabel, strength = 0.32 } = props;
  const ref = useMagnetic<HTMLElement>(strength);

  const content = (
    <>
      <span className="mag-glow" aria-hidden="true" />
      <span className={cn("mag-inner", innerClassName)} data-magnetic-inner>
        {children}
      </span>
    </>
  );

  const shared = {
    className: cn(BASE_CLASS, VARIANT_CLASS[variant], className),
    "data-magnetic": true,
    "data-variant": variant,
    "data-cursor": cursorLabel,
    "aria-label": props["aria-label"],
  };

  if (props.href !== undefined) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement | null>}
        href={props.href}
        onClick={props.onClick}
        download={props.download}
        {...(props.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...shared}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement | null>}
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      aria-pressed={props["aria-pressed"]}
      {...shared}
    >
      {content}
    </button>
  );
}
