import { useSyncExternalStore } from "react";

let support: boolean | null = null;

/** One-time WebGL2 capability probe (the test context is released immediately). */
export function detectWebGL(): boolean {
  if (support !== null) return support;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    support = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    support = false;
  }
  return support;
}

const subscribeNever = () => () => {};

/**
 * `null` during SSR/hydration, then `true` / `false`. Hydration-safe: no
 * effect, no state — the value is read through useSyncExternalStore.
 */
export function useWebGLSupport(): boolean | null {
  return useSyncExternalStore(subscribeNever, detectWebGL, () => null);
}
