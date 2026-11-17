import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * CAD-style feature edges baked into vertex attributes.
 *
 * Instead of drawing separate GL lines (1px, aliased, no hidden-line removal)
 * every triangle carries barycentric-style "distance to edge" coordinates:
 *
 *   aBary — sharp feature edges (dihedral angle above a threshold, boundaries)
 *   aIso  — iso-parametric guide lines on smooth surfaces of revolution
 *
 * A component that should NOT draw its edge is pinned to 1 on all three
 * vertices of the triangle, so only real CAD edges survive. The fragment
 * shader turns the interpolated values into constant-pixel-width,
 * anti-aliased lines with `fwidth()` — and because the lines live on the
 * surface, hidden lines are removed by the depth buffer for free.
 */

const QUANT = 1e4;

function prepared(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry;
  if (geo !== geometry) geometry.dispose();
  geo.deleteAttribute("uv");
  if (!geo.getAttribute("normal")) geo.computeVertexNormals();
  return geo;
}

export interface FeatureOptions {
  /** Dihedral angle (degrees) above which an edge counts as a feature. */
  threshold?: number;
  /** Number of longitudinal iso-lines around the local Y axis (0 = none). */
  isolines?: number;
}

export function withFeatureEdges(
  input: THREE.BufferGeometry | THREE.BufferGeometry[],
  options: FeatureOptions = {},
): THREE.BufferGeometry {
  const { threshold = 28, isolines = 0 } = options;

  const parts = (Array.isArray(input) ? input : [input]).map(prepared);
  const geo = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
  if (!geo) throw new Error("withFeatureEdges: geometries could not be merged");
  if (parts.length > 1) parts.forEach((p) => p.dispose());

  const position = geo.getAttribute("position") as THREE.BufferAttribute;
  const count = position.count;
  const triangles = count / 3;

  // 1 ── weld vertices by quantised position
  const ids = new Uint32Array(count);
  const lookup = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(position.getX(i) * QUANT)},${Math.round(position.getY(i) * QUANT)},${Math.round(position.getZ(i) * QUANT)}`;
    let id = lookup.get(key);
    if (id === undefined) {
      id = lookup.size;
      lookup.set(key, id);
    }
    ids[i] = id;
  }
  const unique = lookup.size;

  // 2 ── face normals
  const faceNormals = new Float32Array(triangles * 3);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  for (let t = 0; t < triangles; t++) {
    a.fromBufferAttribute(position, t * 3);
    b.fromBufferAttribute(position, t * 3 + 1);
    c.fromBufferAttribute(position, t * 3 + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    ab.cross(ac);
    const length = ab.length();
    if (length > 1e-12) ab.multiplyScalar(1 / length);
    faceNormals[t * 3] = ab.x;
    faceNormals[t * 3 + 1] = ab.y;
    faceNormals[t * 3 + 2] = ab.z;
  }

  // 3 ── classify edges (edge e of a triangle is the one opposite vertex e)
  const feature = new Uint8Array(triangles * 3).fill(1);
  const iso = new Uint8Array(triangles * 3);
  const firstSeen = new Map<number, number>();
  const cosThreshold = Math.cos((threshold * Math.PI) / 180);
  const isoStep = isolines > 0 ? (Math.PI * 2) / isolines : 0;

  for (let t = 0; t < triangles; t++) {
    for (let e = 0; e < 3; e++) {
      const slot = t * 3 + e;
      const i0 = t * 3 + ((e + 1) % 3);
      const i1 = t * 3 + ((e + 2) % 3);
      const v0 = ids[i0];
      const v1 = ids[i1];
      if (v0 === v1) {
        feature[slot] = 0;
        continue;
      }

      const key = v0 < v1 ? v0 * unique + v1 : v1 * unique + v0;
      const previous = firstSeen.get(key);
      if (previous === undefined) {
        firstSeen.set(key, slot);
      } else if (previous >= 0) {
        const pt = Math.floor(previous / 3);
        const dot =
          faceNormals[pt * 3] * faceNormals[t * 3] +
          faceNormals[pt * 3 + 1] * faceNormals[t * 3 + 1] +
          faceNormals[pt * 3 + 2] * faceNormals[t * 3 + 2];
        if (dot > cosThreshold) {
          feature[previous] = 0;
          feature[slot] = 0;

          // Smooth edge → candidate iso-line if it runs along the surface of
          // revolution at one of the requested azimuths.
          if (isoStep > 0) {
            const x0 = position.getX(i0);
            const z0 = position.getZ(i0);
            const x1 = position.getX(i1);
            const z1 = position.getZ(i1);
            const r0 = Math.hypot(x0, z0);
            const r1 = Math.hypot(x1, z1);
            if (r0 > 1e-4 && r1 > 1e-4) {
              const az0 = Math.atan2(z0, x0);
              const az1 = Math.atan2(z1, x1);
              const sameAzimuth = Math.abs(Math.atan2(Math.sin(az0 - az1), Math.cos(az0 - az1))) < 1e-3;
              const snapped = Math.abs(az0 / isoStep - Math.round(az0 / isoStep)) < 1e-2;
              if (sameAzimuth && snapped) {
                iso[previous] = 1;
                iso[slot] = 1;
              }
            }
          }
        }
        firstSeen.set(key, -1);
      }
    }
  }

  // 4 ── write attributes
  const bary = new Float32Array(count * 3);
  const isoAttr = new Float32Array(count * 3);
  for (let t = 0; t < triangles; t++) {
    for (let v = 0; v < 3; v++) {
      for (let e = 0; e < 3; e++) {
        const index = (t * 3 + v) * 3 + e;
        const own = v === e ? 1 : 0;
        bary[index] = feature[t * 3 + e] ? own : 1;
        isoAttr[index] = iso[t * 3 + e] ? own : 1;
      }
    }
  }
  geo.setAttribute("aBary", new THREE.BufferAttribute(bary, 3));
  geo.setAttribute("aIso", new THREE.BufferAttribute(isoAttr, 3));
  geo.computeBoundingSphere();
  return geo;
}
