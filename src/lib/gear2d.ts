import { r2 } from "./math";

/**
 * Lightweight 2D gear outline for SVG blueprints (trapezoidal teeth).
 * Deliberately independent from three.js so placeholders stay in the main
 * bundle without pulling in WebGL code. All coordinates are rounded so the
 * server-rendered markup matches the client exactly.
 */
export function gearPath(
  cx: number,
  cy: number,
  pitchRadius: number,
  teeth: number,
  options: { phase?: number; internal?: boolean } = {},
): string {
  const { phase = 0, internal = false } = options;
  const m = (2 * pitchRadius) / teeth;
  const tip = pitchRadius + (internal ? -1 : 1) * m;
  const root = pitchRadius - (internal ? -1 : 1) * 1.25 * m;
  const pitch = (Math.PI * 2) / teeth;

  let d = "";
  for (let k = 0; k < teeth; k++) {
    const centre = phase + k * pitch;
    const corners: Array<[number, number]> = [
      [root, centre - pitch * 0.3],
      [tip, centre - pitch * 0.14],
      [tip, centre + pitch * 0.14],
      [root, centre + pitch * 0.3],
    ];
    corners.forEach(([radius, angle], index) => {
      d += `${k === 0 && index === 0 ? "M" : "L"}${r2(cx + radius * Math.cos(angle))} ${r2(cy + radius * Math.sin(angle))}`;
    });
  }
  return `${d}Z`;
}

/** Polyline path of a zig-zag spring between two points on a vertical axis. */
export function springPath(x: number, y0: number, y1: number, coils: number, halfWidth: number): string {
  const lead = (y1 - y0) * 0.08;
  const start = y0 + lead;
  const end = y1 - lead;
  const step = (end - start) / (coils * 2);
  let d = `M${r2(x)} ${r2(y0)}L${r2(x)} ${r2(start)}`;
  for (let i = 0; i < coils * 2; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    d += `L${r2(x + side * halfWidth)} ${r2(start + step * (i + 0.5))}`;
  }
  return `${d}L${r2(x)} ${r2(end)}L${r2(x)} ${r2(y1)}`;
}
