import * as THREE from "three";

/**
 * Solid of revolution around +Y from a (radius, y) profile.
 *
 * Unlike THREE.LatheGeometry, normals are NOT averaged across sharp profile
 * corners: every band keeps its own slope normal unless the bend is gentle
 * (< `smoothAngle`), so chamfers and shoulders catch crisp specular highlights
 * like machined parts do. Traverse the profile counter-clockwise in the (r, y)
 * half-plane (bottom → outside → top) for outward-facing surfaces.
 *
 * Output is non-indexed (position + normal), ready for `withFeatureEdges`.
 */
export function revolve(
  profile: ReadonlyArray<readonly [radius: number, y: number]>,
  segments = 64,
  smoothAngle = 30,
): THREE.BufferGeometry {
  const bands = profile.length - 1;
  const cosSmooth = Math.cos((smoothAngle * Math.PI) / 180);

  // Per-band 2D normals (nr, ny)
  const bandNormal: Array<[number, number]> = [];
  for (let j = 0; j < bands; j++) {
    const dr = profile[j + 1][0] - profile[j][0];
    const dy = profile[j + 1][1] - profile[j][1];
    const length = Math.hypot(dr, dy) || 1;
    bandNormal.push([dy / length, -dr / length]);
  }

  // Start/end normals per band, averaged with the neighbour on gentle bends.
  const startNormal: Array<[number, number]> = [];
  const endNormal: Array<[number, number]> = [];
  const average = (a: [number, number], b: [number, number]): [number, number] => {
    const x = a[0] + b[0];
    const y = a[1] + b[1];
    const length = Math.hypot(x, y) || 1;
    return [x / length, y / length];
  };
  for (let j = 0; j < bands; j++) {
    const current = bandNormal[j];
    const previous = j > 0 ? bandNormal[j - 1] : null;
    const next = j < bands - 1 ? bandNormal[j + 1] : null;
    const smoothPrev = previous && previous[0] * current[0] + previous[1] * current[1] > cosSmooth;
    const smoothNext = next && next[0] * current[0] + next[1] * current[1] > cosSmooth;
    startNormal.push(smoothPrev && previous ? average(previous, current) : current);
    endNormal.push(smoothNext && next ? average(current, next) : current);
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const sin = new Float32Array(segments + 1);
  const cos = new Float32Array(segments + 1);
  for (let s = 0; s <= segments; s++) {
    const theta = (s / segments) * Math.PI * 2;
    sin[s] = Math.sin(theta);
    cos[s] = Math.cos(theta);
  }

  const vertex = (r: number, y: number, n: [number, number], s: number) => {
    positions.push(r * sin[s], y, r * cos[s]);
    normals.push(n[0] * sin[s], n[1], n[0] * cos[s]);
  };

  for (let j = 0; j < bands; j++) {
    const [r0, y0] = profile[j];
    const [r1, y1] = profile[j + 1];
    if (Math.abs(r0 - r1) < 1e-9 && Math.abs(y0 - y1) < 1e-9) continue;
    const n0 = startNormal[j];
    const n1 = endNormal[j];

    for (let s = 0; s < segments; s++) {
      if (r0 > 1e-9) {
        vertex(r0, y0, n0, s);
        vertex(r0, y0, n0, s + 1);
        vertex(r1, y1, n1, s);
      }
      if (r1 > 1e-9) {
        vertex(r0, y0, n0, s + 1);
        vertex(r1, y1, n1, s + 1);
        vertex(r1, y1, n1, s);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  return geometry;
}

/** Convenience: capped cylinder with optional chamfers, built with `revolve`. */
export function turned(
  radius: number,
  y0: number,
  y1: number,
  options: { chamfer?: number; inner?: number; segments?: number } = {},
): THREE.BufferGeometry {
  const { chamfer = 0, inner = 0, segments = 64 } = options;
  const c = Math.min(chamfer, (y1 - y0) / 2, radius - inner);
  const profile: Array<[number, number]> = [[inner, y0]];
  if (c > 0) {
    profile.push([radius - c, y0], [radius, y0 + c], [radius, y1 - c], [radius - c, y1]);
  } else {
    profile.push([radius, y0], [radius, y1]);
  }
  profile.push([inner, y1]);
  if (inner > 0) profile.push([inner, y0]);
  return revolve(profile, segments);
}
