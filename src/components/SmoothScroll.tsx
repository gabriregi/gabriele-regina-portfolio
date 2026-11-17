"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect, type ReactNode } from "react";

import { gsap, MQ, ScrollTrigger } from "@/lib/gsap";
import { registerLenis } from "@/lib/scroll";
import { appStore } from "@/lib/store";

/**
 * Lenis smooth scrolling driven by GSAP's ticker so that scroll position,
 * ScrollTrigger and every tween advance on the same frame:
 *
 *   gsap.ticker → lenis.raf() → lenis "scroll" → ScrollTrigger.update()
 *
 * Skipped entirely for `prefers-reduced-motion` (native scrolling).
 */
export default function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Always start from the top so the preloader → hero intro is deterministic.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    if (window.matchMedia(MQ.reduced).matches) return;

    const lenis = new Lenis({
      autoRaf: false,
      lerp: 0.095,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    registerLenis(lenis);

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.off("scroll", ScrollTrigger.update);
      lenis.destroy();
      registerLenis(null);
    };
  }, []);

  useEffect(() => {
    // Re-measure every trigger once webfonts have settled and after the intro.
    let cancelled = false;
    const refresh = () => {
      if (cancelled) return;
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    };
    document.fonts.ready.then(refresh);
    appStore.when((s) => s.loaded).then(refresh);
    return () => {
      cancelled = true;
    };
  }, []);

  return <>{children}</>;
}
