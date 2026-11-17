"use client";

import { useEffect, useRef } from "react";

import { gsap, MQ } from "@/lib/gsap";
import { damp } from "@/lib/math";

/**
 * Fixed technical-blueprint backdrop.
 *
 * Layer stack (bottom → top):
 *   1. amber "lit" grid
 *   2. obsidian cover with a soft radial hole — moved with `transform` only,
 *      so the lit grid is revealed around the pointer without any repaint
 *   3. faint titanium grid that is always visible
 *   4. vignette + film grain
 */
export default function BlueprintBackground() {
  const cover = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cover.current;
    if (!el) return;

    const size = { w: el.offsetWidth, h: el.offsetHeight };
    const target = { x: window.innerWidth * 0.68, y: window.innerHeight * 0.36 };
    const current = { ...target };
    const fine = window.matchMedia(MQ.fine).matches;
    const reduced = window.matchMedia(MQ.reduced).matches;
    let last = "";

    const place = () => {
      const transform = `translate3d(${(current.x - size.w / 2).toFixed(1)}px, ${(current.y - size.h / 2).toFixed(1)}px, 0) scale(4)`;
      if (transform === last) return;
      last = transform;
      el.style.transform = transform;
    };

    const onMove = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;
    };
    const onResize = () => {
      size.w = el.offsetWidth;
      size.h = el.offsetHeight;
      last = "";
    };

    const tick = (time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 1 / 20);
      if (!fine && !reduced) {
        // No hover on touch devices: let the spotlight drift on a slow Lissajous path.
        target.x = window.innerWidth * (0.5 + 0.34 * Math.sin(time * 0.21));
        target.y = window.innerHeight * (0.42 + 0.26 * Math.cos(time * 0.17));
      }
      current.x = damp(current.x, target.x, 7, dt);
      current.y = damp(current.y, target.y, 7, dt);
      place();
    };

    place();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-obsidian" aria-hidden="true">
      <div className="bp-grid-lit absolute inset-0" />
      <div ref={cover} className="bp-spot-cover" />
      <div className="bp-grid-dim absolute inset-0" />
      <div className="bp-vignette absolute inset-0" />
      <div className="noise absolute inset-0" />
    </div>
  );
}
