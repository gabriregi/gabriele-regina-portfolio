/**
 * Single GSAP entry point — plugins are registered exactly once, on the client.
 * Import `gsap`, `ScrollTrigger`, `Flip` and `useGSAP` from here, never from
 * the packages directly, so registration order is guaranteed.
 */
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);
  gsap.defaults({ ease: "power3.out", duration: 0.8 });
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/** Signature eases used across the site. */
export const EASE = {
  out: "expo.out",
  inOut: "expo.inOut",
  mech: "power4.inOut",
  slam: "power4.in",
  settle: "elastic.out(1, 0.45)",
  back: "back.out(1.7)",
} as const;

/** Media queries shared by `gsap.matchMedia()` blocks. */
export const MQ = {
  desktop: "(min-width: 1024px)",
  mobile: "(max-width: 1023.98px)",
  motion: "(prefers-reduced-motion: no-preference)",
  reduced: "(prefers-reduced-motion: reduce)",
  fine: "(hover: hover) and (pointer: fine)",
} as const;

export { Flip, gsap, ScrollTrigger, useGSAP };
