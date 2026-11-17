import * as THREE from "three";

export interface SpringSpec {
  /** Mean coil radius. */
  coilRadius: number;
  wireRadius: number;
  /** Total number of turns, including the closed end coils. */
  turns: number;
  /** Closed ("dead") turns at each end — pitch equals the wire diameter. */
  endTurns: number;
  segmentsPerTurn?: number;
  radialSegments?: number;
}

/**
 * Parametric compression spring with closed ends.
 *
 * The helix is re-evaluated analytically every frame for the current free
 * length L, so compression changes the pitch of the active coils only (the
 * end coils stay closed) and the wire keeps a perfectly round section:
 *
 *   y(n) = r_w + d·n + (L − d·(1 + N))·Ŵ(n)
 *
 * where n is the turn coordinate, d the wire diameter, N the total turns and
 * Ŵ the normalised integral of a smooth "active coil" window.
 */
export class HelicalSpring {
  readonly geometry: THREE.BufferGeometry;
  readonly solidLength: number;

  private readonly spec: Required<SpringSpec>;
  private readonly rings: number;
  private readonly turnAt: Float32Array;
  private readonly cumulative: Float32Array;
  private readonly window: Float32Array;
  private readonly position: THREE.BufferAttribute;
  private readonly normal: THREE.BufferAttribute;
  private readonly cosPhi: Float32Array;
  private readonly sinPhi: Float32Array;
  private length = -1;

  constructor(spec: SpringSpec) {
    this.spec = { segmentsPerTurn: 36, radialSegments: 10, ...spec };
    const { turns, endTurns, segmentsPerTurn, radialSegments, wireRadius } = this.spec;

    this.solidLength = wireRadius * 2 * (turns + 1);
    this.rings = Math.round(turns * segmentsPerTurn) + 1;
    const rings = this.rings;

    // Smooth window: 0 on the closed end coils, 1 on the active coils.
    this.turnAt = new Float32Array(rings);
    this.window = new Float32Array(rings);
    this.cumulative = new Float32Array(rings);
    const blend = 0.6;
    const ramp = (x: number) => {
      const t = Math.min(1, Math.max(0, x));
      return t * t * (3 - 2 * t);
    };
    for (let i = 0; i < rings; i++) {
      const n = (i / (rings - 1)) * turns;
      this.turnAt[i] = n;
      this.window[i] = ramp((n - (endTurns - blend / 2)) / blend) * ramp((turns - endTurns + blend / 2 - n) / blend);
    }
    // Trapezoidal integral of the window, then normalise both arrays.
    const dn = turns / (rings - 1);
    for (let i = 1; i < rings; i++) {
      this.cumulative[i] = this.cumulative[i - 1] + ((this.window[i] + this.window[i - 1]) / 2) * dn;
    }
    const total = this.cumulative[rings - 1];
    for (let i = 0; i < rings; i++) {
      this.cumulative[i] /= total;
      this.window[i] /= total;
    }

    this.cosPhi = new Float32Array(radialSegments);
    this.sinPhi = new Float32Array(radialSegments);
    for (let k = 0; k < radialSegments; k++) {
      const phi = (k / radialSegments) * Math.PI * 2;
      this.cosPhi[k] = Math.cos(phi);
      this.sinPhi[k] = Math.sin(phi);
    }

    // Tube body (rings × radial) + two capped ends (centre + ring each).
    const bodyVertices = rings * radialSegments;
    const capVertices = 2 * (radialSegments + 1);
    const vertexCount = bodyVertices + capVertices;

    this.position = new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3);
    this.normal = new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3);
    this.position.setUsage(THREE.DynamicDrawUsage);
    this.normal.setUsage(THREE.DynamicDrawUsage);

    // Blueprint lines run along the wire on every second radial vertex.
    const bary = new Float32Array(vertexCount * 3).fill(1);
    const iso = new Float32Array(vertexCount * 3).fill(1);
    for (let i = 0; i < rings; i++) {
      for (let k = 0; k < radialSegments; k++) {
        iso[(i * radialSegments + k) * 3] = k % 2 === 0 ? 0 : 1;
      }
    }

    const indices: number[] = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let k = 0; k < radialSegments; k++) {
        const k1 = (k + 1) % radialSegments;
        const a = i * radialSegments + k;
        const b = i * radialSegments + k1;
        const c = (i + 1) * radialSegments + k;
        const d = (i + 1) * radialSegments + k1;
        indices.push(a, b, c, b, d, c);
      }
    }
    for (let cap = 0; cap < 2; cap++) {
      const base = bodyVertices + cap * (radialSegments + 1);
      for (let k = 0; k < radialSegments; k++) {
        const k1 = (k + 1) % radialSegments;
        if (cap === 0) indices.push(base, base + 1 + k1, base + 1 + k);
        else indices.push(base, base + 1 + k, base + 1 + k1);
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", this.position);
    this.geometry.setAttribute("normal", this.normal);
    this.geometry.setAttribute("aBary", new THREE.BufferAttribute(bary, 3));
    this.geometry.setAttribute("aIso", new THREE.BufferAttribute(iso, 3));
    this.geometry.setIndex(indices);
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4);
  }

  /** Rebuild the helix for a new overall length (seat to seat). */
  update(length: number): void {
    const L = Math.max(length, this.solidLength + 1e-3);
    if (Math.abs(L - this.length) < 1e-5) return;
    this.length = L;

    const { coilRadius: R, wireRadius: rw, turns, radialSegments } = this.spec;
    const d = rw * 2;
    const slack = L - d * (1 + turns);
    const pos = this.position.array as Float32Array;
    const nor = this.normal.array as Float32Array;
    const TWO_PI = Math.PI * 2;

    let cx = 0;
    let cy = 0;
    let cz = 0;
    let tx = 0;
    let ty = 0;
    let tz = 0;

    for (let i = 0; i < this.rings; i++) {
      const n = this.turnAt[i];
      const angle = n * TWO_PI;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      cx = R * cos;
      cy = rw + d * n + slack * this.cumulative[i];
      cz = -R * sin;

      // Tangent d/dn of the centre line (normalised)
      tx = -TWO_PI * R * sin;
      ty = d + slack * this.window[i];
      tz = -TWO_PI * R * cos;
      const tl = 1 / Math.hypot(tx, ty, tz);
      tx *= tl;
      ty *= tl;
      tz *= tl;

      // Frame: N1 radial, N2 = T × N1
      const n1x = cos;
      const n1z = -sin;
      const n2x = ty * n1z;
      const n2y = tz * n1x - tx * n1z;
      const n2z = -ty * n1x;

      for (let k = 0; k < radialSegments; k++) {
        const o = (i * radialSegments + k) * 3;
        const nx = this.cosPhi[k] * n1x + this.sinPhi[k] * n2x;
        const ny = this.sinPhi[k] * n2y;
        const nz = this.cosPhi[k] * n1z + this.sinPhi[k] * n2z;
        nor[o] = nx;
        nor[o + 1] = ny;
        nor[o + 2] = nz;
        pos[o] = cx + rw * nx;
        pos[o + 1] = cy + rw * ny;
        pos[o + 2] = cz + rw * nz;
      }

      // End caps reuse the first / last ring.
      if (i === 0 || i === this.rings - 1) {
        const cap = i === 0 ? 0 : 1;
        const sign = cap === 0 ? -1 : 1;
        const base = (this.rings * radialSegments + cap * (radialSegments + 1)) * 3;
        pos[base] = cx;
        pos[base + 1] = cy;
        pos[base + 2] = cz;
        nor[base] = tx * sign;
        nor[base + 1] = ty * sign;
        nor[base + 2] = tz * sign;
        for (let k = 0; k < radialSegments; k++) {
          const src = (i * radialSegments + k) * 3;
          const dst = base + (k + 1) * 3;
          pos[dst] = pos[src];
          pos[dst + 1] = pos[src + 1];
          pos[dst + 2] = pos[src + 2];
          nor[dst] = tx * sign;
          nor[dst + 1] = ty * sign;
          nor[dst + 2] = tz * sign;
        }
      }
    }

    this.position.needsUpdate = true;
    this.normal.needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
