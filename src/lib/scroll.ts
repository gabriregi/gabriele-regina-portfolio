import type Lenis from "lenis";

/**
 * Imperative scroll facade. The Lenis instance is owned by <SmoothScroll/>;
 * everything else talks to it through these helpers so it also degrades
 * gracefully to native scrolling (reduced motion, no JS smoothing).
 */
let lenis: Lenis | null = null;
let locks = 0;

function applyLock(): void {
  if (typeof document === "undefined") return;
  const locked = locks > 0;
  document.documentElement.classList.toggle("scroll-locked", locked);
  if (!lenis) return;
  if (locked) lenis.stop();
  else lenis.start();
}

export function registerLenis(instance: Lenis | null): void {
  lenis = instance;
  applyLock();
}

export function lockScroll(): void {
  locks += 1;
  applyLock();
}

export function unlockScroll(): void {
  locks = Math.max(0, locks - 1);
  applyLock();
}

export interface ScrollToOptions {
  offset?: number;
  immediate?: boolean;
  duration?: number;
}

const easeOutQuart = (t: number): number => 1 - Math.pow(1 - t, 4);

export function scrollToTarget(target: string | number | HTMLElement, options: ScrollToOptions = {}): void {
  const { offset = 0, immediate = false, duration = 1.5 } = options;

  if (lenis) {
    lenis.scrollTo(target, { offset, immediate, duration, easing: easeOutQuart, force: true });
    return;
  }

  let top = 0;
  if (typeof target === "number") {
    top = target;
  } else {
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    top = el.getBoundingClientRect().top + window.scrollY;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: top + offset, behavior: immediate || reduce ? "auto" : "smooth" });
}

/** Signed scroll velocity (px / frame-ish). 0 when smoothing is disabled. */
export function getScrollVelocity(): number {
  return lenis ? lenis.velocity : 0;
}
