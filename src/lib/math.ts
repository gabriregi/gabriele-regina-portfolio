export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

export const clamp01 = (v: number): number => clamp(v, 0, 1);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const mapRange = (
  v: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number => {
  if (inMax === inMin) return outMin;
  return lerp(outMin, outMax, clamp01((v - inMin) / (inMax - inMin)));
};

export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Frame-rate independent exponential damping (lambda ≈ responsiveness, 1/s). */
export const damp = (current: number, target: number, lambda: number, dt: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/**
 * Round to 2 decimals. Every number that ends up in server-rendered SVG markup
 * goes through this so that server and client output are byte-identical.
 */
export const r2 = (n: number): number => Math.round(n * 100) / 100;

export const pad = (n: number, length = 2): string =>
  String(Math.max(0, Math.round(n))).padStart(length, "0");

/** Small, fast, seedable PRNG — deterministic procedural visuals (no Math.random in render). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash → 32-bit seed. */
export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Tiny class-name joiner. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/** Critically-inspired spring integrator used by magnetic UI. */
export interface Spring {
  x: number;
  v: number;
  target: number;
}

export function stepSpring(s: Spring, stiffness: number, damping: number, dt: number): void {
  const a = (s.target - s.x) * stiffness - s.v * damping;
  s.v += a * dt;
  s.x += s.v * dt;
}
