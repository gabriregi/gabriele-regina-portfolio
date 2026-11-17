import * as THREE from "three";

/**
 * Parametric involute spur-gear profiles (ISO-style proportions).
 *
 *   pitch radius      r  = m·z / 2
 *   base radius       rb = r·cos(α)
 *   tip radius        ra = r + ha·m
 *   root radius       rf = r − hf·m
 *
 * Tooth flanks are true involutes of the base circle, so gears generated with
 * the same module mesh correctly when phased by the kinematics in MechAssembly.
 * By convention a tooth is centred on angle `phase` (default 0).
 */
export interface GearSpec {
  teeth: number;
  module: number;
  /** Pressure angle in radians (default 20°). */
  pressureAngle?: number;
  /** Addendum / dedendum coefficients (× module). */
  addendum?: number;
  dedendum?: number;
  /** Angular position of the first tooth centre. */
  phase?: number;
  /** Samples along each involute flank. */
  samples?: number;
}

const involute = (angle: number): number => Math.tan(angle) - angle;

export const pitchRadius = (spec: Pick<GearSpec, "teeth" | "module">): number =>
  (spec.module * spec.teeth) / 2;

/** Closed, counter-clockwise outline of an external involute gear. */
export function gearOutline(spec: GearSpec): THREE.Vector2[] {
  const { teeth: z, module: m } = spec;
  const alpha = spec.pressureAngle ?? (20 * Math.PI) / 180;
  const samples = spec.samples ?? 5;
  const phase = spec.phase ?? 0;

  const r = pitchRadius(spec);
  const rb = r * Math.cos(alpha);
  const ra = r + (spec.addendum ?? 1) * m;
  const rf = r - (spec.dedendum ?? 1.25) * m;
  const rStart = Math.max(rb, rf);
  const undercut = rf < rb - 1e-9;

  // Half tooth thickness (as an angle) at the pitch circle.
  const psi = Math.PI / (2 * z);
  // Half tooth angle at radius rho, following the involute flank.
  const halfAngle = (rho: number): number => {
    const t = Math.sqrt(Math.max((rho / rb) ** 2 - 1, 0));
    return psi + involute(alpha) - (t - Math.atan(t));
  };

  const points: THREE.Vector2[] = [];
  const push = (rho: number, angle: number) =>
    points.push(new THREE.Vector2(rho * Math.cos(angle), rho * Math.sin(angle)));

  const pitch = (2 * Math.PI) / z;
  const hStart = halfAngle(rStart);

  for (let k = 0; k < z; k++) {
    const centre = phase + k * pitch;

    // Leading flank (root → tip)
    if (undercut) push(rf, centre - hStart);
    for (let i = 0; i <= samples; i++) {
      const rho = rStart + ((ra - rStart) * i) / samples;
      push(rho, centre - Math.max(halfAngle(rho), 0));
    }
    // Trailing flank (tip → root)
    for (let i = samples; i >= 0; i--) {
      const rho = rStart + ((ra - rStart) * i) / samples;
      push(rho, centre + Math.max(halfAngle(rho), 0));
    }
    if (undercut) push(rf, centre + hStart);

    // Root land towards the next tooth
    const a0 = centre + hStart;
    const a1 = centre + pitch - hStart;
    push(rf, (a0 + a1) / 2);
  }

  return points;
}

export interface GearBodyOptions {
  thickness: number;
  bore?: number;
  /** Lightening holes: count, pitch-circle radius, hole radius. */
  holes?: { count: number; radius: number; size: number; phase?: number };
  bevel?: number;
}

const circlePath = (x: number, y: number, radius: number): THREE.Path =>
  new THREE.Path().absarc(x, y, radius, 0, Math.PI * 2, false);

function extrude(shape: THREE.Shape, thickness: number, bevel: number, curveSegments = 28): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    steps: 1,
    curveSegments,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    // Keep the body on the true outline; the chamfer cuts inwards.
    bevelOffset: -bevel,
    bevelSegments: 1,
  });
  // Extrusion runs along +Z from −bevel … depth+bevel → stand it up on +Y, base at y = 0.
  geometry.translate(0, 0, bevel);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** External spur gear solid, axis = +Y, resting on y = 0. */
export function createGearGeometry(spec: GearSpec, body: GearBodyOptions): THREE.BufferGeometry {
  const shape = new THREE.Shape(gearOutline(spec));
  if (body.bore) shape.holes.push(circlePath(0, 0, body.bore));
  if (body.holes) {
    const { count, radius, size, phase = 0 } = body.holes;
    for (let i = 0; i < count; i++) {
      const a = phase + (i * Math.PI * 2) / count;
      shape.holes.push(circlePath(radius * Math.cos(a), radius * Math.sin(a), size));
    }
  }
  return extrude(shape, body.thickness, body.bevel ?? 0);
}

export interface RingGearOptions {
  thickness: number;
  /** Radial rim width outside the tooth roots. */
  rim: number;
  bolts?: { count: number; size: number };
  bevel?: number;
}

/**
 * Internal (ring) gear, axis = +Y. The cut-out is an external profile with
 * swapped addendum/dedendum, phased by half a pitch so that a ring *tooth*
 * (material) is centred on angle 0.
 */
export function createRingGearGeometry(spec: GearSpec, ring: RingGearOptions): THREE.BufferGeometry {
  const r = pitchRadius(spec);
  const rootRadius = r + 1.25 * spec.module;
  const outer = rootRadius + ring.rim;

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  shape.holes.push(
    new THREE.Path(
      gearOutline({ ...spec, addendum: 1.25, dedendum: 1, phase: (spec.phase ?? 0) + Math.PI / spec.teeth }),
    ),
  );
  if (ring.bolts) {
    const boltCircle = rootRadius + ring.rim / 2;
    for (let i = 0; i < ring.bolts.count; i++) {
      const a = ((i + 0.5) * Math.PI * 2) / ring.bolts.count;
      shape.holes.push(circlePath(boltCircle * Math.cos(a), boltCircle * Math.sin(a), ring.bolts.size));
    }
  }
  return extrude(shape, ring.thickness, ring.bevel ?? 0, 72);
}

/** Flat plate from an arbitrary outline (carrier spider, flanges), axis = +Y. */
export function createPlateGeometry(
  outline: THREE.Vector2[] | THREE.Shape,
  thickness: number,
  holes: Array<{ x: number; y: number; r: number }> = [],
  bevel = 0,
  curveSegments = 28,
): THREE.BufferGeometry {
  const shape = outline instanceof THREE.Shape ? outline : new THREE.Shape(outline);
  holes.forEach((h) => shape.holes.push(circlePath(h.x, h.y, h.r)));
  return extrude(shape, thickness, bevel, curveSegments);
}
