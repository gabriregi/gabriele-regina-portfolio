import * as THREE from "three";

import { createGearGeometry, createPlateGeometry, createRingGearGeometry } from "./gear";
import {
  createBlueprintMetalMaterial,
  createSharedUniforms,
  srgb,
  type BlueprintMetalOptions,
  type SharedUniforms,
} from "./material";
import { revolve, turned } from "./revolve";
import {
  DAMPING_RATIO,
  GEAR_RATIO,
  MODULE,
  NATURAL_FREQUENCY_HZ,
  PLANET_COUNT,
  UNIT_TO_MM,
  Z_PLANET,
  Z_RING,
  Z_SUN,
} from "./spec";
import { HelicalSpring } from "./spring";
import { withFeatureEdges } from "./wire";

/* ──────────────────────────────────────────────────────────────────────────
 *  Design parameters (scene units — 1 unit ≙ 100 mm for telemetry)
 * ────────────────────────────────────────────────────────────────────────── */
const CENTRE_DISTANCE = (MODULE * (Z_SUN + Z_PLANET)) / 2;
const RING_RIM = 0.16;
const RING_OUTER = (MODULE * Z_RING) / 2 + 1.25 * MODULE + RING_RIM;

const SEAT_Y = 0.84; // top face of the lower spring perch
const SPRING_FREE_LENGTH = 1.46;
const SPRING = { coilRadius: 0.45, wireRadius: 0.05, turns: 7.5, endTurns: 1 } as const;

/** Exploded-view travel along +Y (local units) for each sub-assembly. */
const EXPLODE = {
  base: -0.7,
  shaft: -1.0, // relative to the sun
  sun: 0.35,
  planets: 0.7,
  pins: 1.0,
  spider: 1.3,
  strut: 1.8,
  damper: 0.2, // relative to the strut
  spring: 0.6, // relative to the strut
  sprung: 1.2, // relative to the strut
} as const;
const EXPLODE_UP = EXPLODE.strut + EXPLODE.sprung;
const EXPLODE_DOWN = -(EXPLODE.sun + EXPLODE.shaft);

/* Spring–mass–damper (mass-normalised): ẍ + 2ζωₙẋ + ωₙ²x = f */
const OMEGA_N = Math.PI * 2 * NATURAL_FREQUENCY_HZ;
const STIFFNESS = OMEGA_N * OMEGA_N;
const DAMPING = 2 * DAMPING_RATIO * OMEGA_N;
const X_MAX = 0.44;
const X_MIN = -0.2;
const SUBSTEP = 1 / 240;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));

const PALETTE = {
  titanium: { color: "#c8c8cf", roughness: 0.32, line: "#e4e4e7", machined: 0.17 },
  steel: { color: "#8a8a93", roughness: 0.38, line: "#b4b4bd", machined: 0.16 },
  gunmetal: { color: "#4b4b54", roughness: 0.4, line: "#d4d4d8", lineAlpha: 0.75, machined: 0.14 },
  amber: { color: "#e2912a", roughness: 0.3, line: "#f59e0b", machined: 0.12 },
  chrome: { color: "#f4f4f6", roughness: 0.07, line: "#e4e4e7" },
} satisfies Record<string, BlueprintMetalOptions>;

type MaterialKey = keyof typeof PALETTE;

interface Part {
  object: THREE.Object3D;
  baseY: number;
  /** Extra Y travel at full explosion. */
  explodeY: number;
  /** Sub-range of the explode parameter this part moves in (cascade). */
  range: [number, number];
}

export interface MechInput {
  time: number;
  /** Pointer speed in viewport-heights per second. */
  pointerSpeed: number;
  /** Signed vertical pointer velocity (down = positive), viewport-heights / s. */
  pointerVy: number;
  /** Signed scroll velocity from Lenis. */
  scrollVelocity: number;
  /** One-shot velocity kick (consumed by the caller). */
  impulse: number;
  /** 0 = blueprint wireframe, 1 = metallic PBR. */
  reveal: number;
  /** 0 = assembled, 1 = exploded view. */
  explode: number;
  reducedMotion: boolean;
}

export interface MechTelemetry {
  displacementMm: number;
  velocityMmS: number;
  sunRpm: number;
  carrierRpm: number;
}

/**
 * Imperative three.js model of the hero centerpiece: a planetary gear stage
 * (fixed ring, driven sun, 3 planets on a carrier) carrying a coil-over
 * spring–mass–damper strut. Owns its geometries/materials and a tiny physics
 * state; React only mounts `root` and calls `update()` once per frame.
 */
export class MechAssembly {
  readonly root = new THREE.Group();
  readonly uniforms: SharedUniforms = createSharedUniforms();
  /** Local-space anchor points for HUD call-outs. */
  readonly anchors = {
    mass: new THREE.Object3D(),
    spring: new THREE.Object3D(),
    damper: new THREE.Object3D(),
    gears: new THREE.Object3D(),
  };
  /** Height span of the assembled model in local units (for camera framing). */
  readonly bounds = { minY: -0.74, maxY: 2.8, radius: 1.8 };

  private readonly materials = new Map<MaterialKey, THREE.MeshStandardMaterial>();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly parts: Part[] = [];
  private readonly spring = new HelicalSpring(SPRING);

  private readonly sun = new THREE.Group();
  private readonly carrier = new THREE.Group();
  private readonly planets: THREE.Mesh[] = [];
  private readonly planetAngles: number[] = [];
  private readonly sprung = new THREE.Group(); // upper perch + rod + mass
  private readonly springMesh: THREE.Mesh;

  private sunAngle = 0;
  private boost = 0;
  private x = 0; // spring compression (+ = compressed)
  private v = 0;
  private accumulator = 0;
  private readonly telemetry: MechTelemetry = { displacementMm: 0, velocityMmS: 0, sunRpm: 0, carrierRpm: 0 };

  constructor() {
    this.root.name = "MechAssembly";
    this.springMesh = new THREE.Mesh(this.spring.geometry, this.material("amber"));
    this.springMesh.frustumCulled = false;
    this.build();
    this.spring.update(SPRING_FREE_LENGTH);
    this.applyKinematics();
    this.applyExplode(0);
  }

  /* ── construction ─────────────────────────────────────────────────────── */

  private material(key: MaterialKey): THREE.MeshStandardMaterial {
    let material = this.materials.get(key);
    if (!material) {
      material = createBlueprintMetalMaterial(PALETTE[key], this.uniforms);
      this.materials.set(key, material);
    }
    return material;
  }

  private mesh(geometry: THREE.BufferGeometry, key: MaterialKey): THREE.Mesh {
    this.geometries.push(geometry);
    return new THREE.Mesh(geometry, this.material(key));
  }

  private part(
    object: THREE.Object3D,
    parent: THREE.Object3D,
    baseY: number,
    explodeY: number,
    range: [number, number] = [0, 1],
  ): void {
    object.position.y = baseY;
    parent.add(object);
    this.parts.push({ object, baseY, explodeY, range });
  }

  private build(): void {
    const gear = { module: MODULE } as const;

    /* Housing base plate — bolted flange */
    const flangeHoles: Array<{ x: number; y: number; r: number }> = [{ x: 0, y: 0, r: 0.16 }];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + Math.PI / 6;
      flangeHoles.push({ x: 1.715 * Math.cos(a), y: 1.715 * Math.sin(a), r: 0.042 });
    }
    const baseShape = new THREE.Shape().absarc(0, 0, 1.8, 0, Math.PI * 2, false);
    const base = this.mesh(
      withFeatureEdges(createPlateGeometry(baseShape, 0.12, flangeHoles, 0.012, 72), { isolines: 0 }),
      "gunmetal",
    );
    this.part(base, this.root, -0.12, EXPLODE.base, [0.1, 1]);

    /* Ring gear (fixed) */
    const ring = this.mesh(
      withFeatureEdges(
        createRingGearGeometry(
          { ...gear, teeth: Z_RING },
          { thickness: 0.3, rim: RING_RIM, bolts: { count: 8, size: 0.034 }, bevel: 0.008 },
        ),
      ),
      "steel",
    );
    this.part(ring, this.root, 0, 0);

    /* Input shaft (drops out below in the exploded view) */
    const shaft = this.mesh(
      withFeatureEdges(
        [
          turned(0.1, -0.62, 0.34, { chamfer: 0.015, segments: 40 }),
          turned(0.14, -0.74, -0.62, { chamfer: 0.02, segments: 40 }),
        ],
        { isolines: 8 },
      ),
      "chrome",
    );
    this.part(shaft, this.sun, 0, EXPLODE.shaft, [0, 0.85]);

    /* Sun gear + hub */
    const sunGear = this.mesh(
      withFeatureEdges([
        createGearGeometry({ ...gear, teeth: Z_SUN }, { thickness: 0.3, bore: 0.1, bevel: 0.008 }),
        turned(0.2, 0.3, 0.345, { chamfer: 0.012, inner: 0.1, segments: 40 }),
      ]),
      "amber",
    );
    this.sun.add(sunGear);
    this.part(this.sun, this.root, 0.01, EXPLODE.sun, [0.05, 0.8]);

    /* Carrier: planets, pins, spider plate, hub + output shaft, strut */
    this.part(this.carrier, this.root, 0, 0);

    const planetGeometry = withFeatureEdges(
      createGearGeometry(
        { ...gear, teeth: Z_PLANET },
        { thickness: 0.28, bore: 0.12, holes: { count: 5, radius: 0.275, size: 0.078 }, bevel: 0.008 },
      ),
    );
    const pinGeometry = withFeatureEdges(
      [turned(0.085, 0, 0.44, { segments: 32 }), turned(0.125, 0.44, 0.475, { chamfer: 0.012, segments: 32 })],
      { isolines: 4 },
    );
    this.geometries.push(planetGeometry, pinGeometry);

    const planetStage = new THREE.Group();
    const pinStage = new THREE.Group();
    const pinHoles: Array<{ x: number; y: number; r: number }> = [];
    for (let i = 0; i < PLANET_COUNT; i++) {
      const theta = (i * Math.PI * 2) / PLANET_COUNT;
      const px = CENTRE_DISTANCE * Math.cos(theta);
      const pz = -CENTRE_DISTANCE * Math.sin(theta);
      this.planetAngles.push(theta);

      const planet = new THREE.Mesh(planetGeometry, this.material("titanium"));
      planet.position.set(px, 0, pz);
      planetStage.add(planet);
      this.planets.push(planet);

      const pin = new THREE.Mesh(pinGeometry, this.material("chrome"));
      pin.position.set(px, 0, pz);
      pinStage.add(pin);

      // Plate outline lives in shape space (x, y) → world (x, ·, −y)
      pinHoles.push({ x: px, y: -pz, r: 0.085 });
    }
    this.part(planetStage, this.carrier, 0.02, EXPLODE.planets, [0.1, 0.9]);
    this.part(pinStage, this.carrier, 0, EXPLODE.pins, [0.15, 0.95]);

    const spiderOutline: THREE.Vector2[] = [];
    const lobes = 180;
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const r = 0.34 + 0.76 * Math.pow((1 + Math.cos(PLANET_COUNT * a)) / 2, 3);
      spiderOutline.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)));
    }
    const spider = this.mesh(
      withFeatureEdges(
        [
          createPlateGeometry(spiderOutline, 0.07, pinHoles, 0.008).translate(0, 0.36, 0),
          revolve(
            [
              [0, 0.43],
              [0.3, 0.43],
              [0.3, 0.47],
              [0.25, 0.52],
              [0.12, 0.52],
              [0.12, 0.78],
              [0, 0.78],
            ],
            48,
          ),
        ],
        { isolines: 8 },
      ),
      "gunmetal",
    );
    this.part(spider, this.carrier, 0, EXPLODE.spider, [0.15, 1]);

    /* Coil-over strut */
    const strut = new THREE.Group();
    this.part(strut, this.carrier, 0, EXPLODE.strut, [0.2, 1]);

    const lowerPerch = this.mesh(
      withFeatureEdges(
        revolve(
          [
            [0, 0.78],
            [0.62, 0.78],
            [0.64, 0.8],
            [0.64, 0.84],
            [0.36, 0.84],
            [0.33, 0.9],
            [0, 0.9],
          ],
          72,
        ),
        { isolines: 8 },
      ),
      "titanium",
    );
    strut.add(lowerPerch);

    const damper = this.mesh(
      withFeatureEdges(
        revolve(
          [
            [0, 0.9],
            [0.2, 0.9],
            [0.2, 1.68],
            [0.225, 1.7],
            [0.225, 1.75],
            [0.21, 1.765],
            [0.07, 1.765],
            [0.07, 1.74],
            [0, 1.74],
          ],
          56,
        ),
        { isolines: 8 },
      ),
      "gunmetal",
    );
    this.part(damper, strut, 0, EXPLODE.damper, [0.35, 1]);

    this.part(this.springMesh, strut, SEAT_Y, EXPLODE.spring, [0.3, 1]);

    const top = SEAT_Y + SPRING_FREE_LENGTH; // underside of the upper perch at rest
    const upperPerch = this.mesh(
      withFeatureEdges(
        revolve(
          [
            [0, top - 0.06],
            [0.33, top - 0.06],
            [0.36, top],
            [0.64, top],
            [0.64, top + 0.04],
            [0.62, top + 0.06],
            [0, top + 0.06],
          ],
          72,
        ),
        { isolines: 8 },
      ),
      "titanium",
    );
    const rod = this.mesh(
      withFeatureEdges(turned(0.055, top - 1.02, top - 0.06, { segments: 28 }), { isolines: 4 }),
      "chrome",
    );
    const massY = top + 0.06;
    const mass = this.mesh(
      withFeatureEdges(
        revolve(
          [
            [0, massY],
            [0.55, massY],
            [0.58, massY + 0.03],
            [0.58, massY + 0.13],
            [0.55, massY + 0.16],
            [0.55, massY + 0.2],
            [0.58, massY + 0.23],
            [0.58, massY + 0.33],
            [0.55, massY + 0.36],
            [0.22, massY + 0.36],
            [0.22, massY + 0.43],
            [0.19, massY + 0.46],
            [0, massY + 0.46],
          ],
          72,
        ),
        { isolines: 12 },
      ),
      "steel",
    );
    const accent = this.mesh(
      withFeatureEdges(turned(0.563, massY + 0.165, massY + 0.195, { inner: 0.54, segments: 72 })),
      "amber",
    );
    this.sprung.add(upperPerch, rod, mass, accent);
    this.part(this.sprung, strut, 0, EXPLODE.sprung, [0.35, 1]);

    /* Call-out anchors */
    this.anchors.mass.position.set(0.58, massY + 0.2, 0);
    this.anchors.spring.position.set(SPRING.coilRadius + 0.05, SEAT_Y + SPRING_FREE_LENGTH * 0.5, 0);
    this.anchors.damper.position.set(0.21, 1.3, 0);
    this.anchors.gears.position.set(RING_OUTER, 0.15, 0);
    this.sprung.add(this.anchors.mass);
    strut.add(this.anchors.spring, this.anchors.damper);
    this.root.add(this.anchors.gears);

    this.bounds.maxY = massY + 0.46;
  }

  /* ── per-frame update ─────────────────────────────────────────────────── */

  update(dt: number, input: MechInput): MechTelemetry {
    const step = Math.min(dt, 1 / 20);

    // Drive: idle speed + flywheel-like boost from pointer / scroll energy.
    const energy = clamp(input.pointerSpeed * 1.7 + Math.abs(input.scrollVelocity) * 0.035, 0, 9);
    this.boost = damp(this.boost, energy, energy > this.boost ? 6 : 1.1, step);
    const omegaSun = (input.reducedMotion ? 0.35 : 0.85) + (input.reducedMotion ? 0 : this.boost);
    this.sunAngle += omegaSun * step;

    // Spring–mass–damper, fixed-step semi-implicit Euler.
    if (input.impulse !== 0) this.v += input.impulse;
    const idle =
      3.2 * Math.sin(input.time * Math.PI * 2 * 0.21) + 1.6 * Math.sin(input.time * Math.PI * 2 * 0.53 + 1.3);
    const drive = input.reducedMotion
      ? 0
      : clamp(input.pointerVy * 9, -28, 28) + clamp(input.scrollVelocity * 0.22, -22, 22);
    const force = idle + drive;

    this.accumulator += step;
    while (this.accumulator >= SUBSTEP) {
      this.accumulator -= SUBSTEP;
      const a = force - DAMPING * this.v - STIFFNESS * this.x;
      this.v += a * SUBSTEP;
      this.x += this.v * SUBSTEP;
      if (this.x > X_MAX) {
        this.x = X_MAX;
        this.v *= -0.35; // bump stop
      } else if (this.x < X_MIN) {
        this.x = X_MIN;
        this.v *= -0.35;
      }
    }

    this.spring.update(SPRING_FREE_LENGTH - this.x);
    this.applyKinematics();
    this.applyExplode(input.explode);

    // Shader state
    const u = this.uniforms;
    u.uTime.value = input.time;
    u.uReveal.value = clamp(input.reveal, 0, 1);
    u.uEdgeDarken.value = 0.55;
    const scale = this.root.scale.y;
    const e = clamp(input.explode, 0, 1);
    u.uScan.value.set(
      this.root.position.y + scale * (this.bounds.minY - EXPLODE_DOWN * e - 0.1),
      this.root.position.y + scale * (this.bounds.maxY + EXPLODE_UP * e + 0.1),
    );

    const t = this.telemetry;
    t.displacementMm = this.x * UNIT_TO_MM;
    t.velocityMmS = this.v * UNIT_TO_MM;
    t.sunRpm = (omegaSun * 60) / (Math.PI * 2);
    t.carrierRpm = t.sunRpm / GEAR_RATIO;
    return t;
  }

  /**
   * Light theme: the blueprint phase becomes dark ink on drafting paper.
   * The metallic (PBR) phase is untouched.
   */
  setTheme(light: boolean): void {
    this.uniforms.uFill.value.copy(srgb(light ? "#f4f1ea" : "#0b0b0e"));
    this.uniforms.uGlow.value.copy(srgb(light ? "#d97706" : "#f59e0b"));
    for (const [key, material] of this.materials) {
      const uniform = material.userData.lineColor as THREE.IUniform<THREE.Vector3> | undefined;
      const dark = material.userData.darkLine as THREE.Vector3 | undefined;
      if (!uniform || !dark) continue;
      uniform.value.copy(light ? srgb(key === "amber" ? "#c2680a" : "#1d1b16") : dark);
    }
  }

  /** Line half-width in device pixels (call when DPR changes). */
  setLineWidth(pixels: number): void {
    this.uniforms.uLine.value = pixels;
  }

  /** Local-space Y extent for a given explode amount (camera framing). */
  extent(explode: number): { minY: number; maxY: number } {
    const e = clamp(explode, 0, 1);
    return { minY: this.bounds.minY - EXPLODE_DOWN * e, maxY: this.bounds.maxY + EXPLODE_UP * e };
  }

  private applyKinematics(): void {
    // Willis equation with the ring fixed: ω_carrier = ω_sun · Zs / (Zs + Zr)
    const carrierAngle = (this.sunAngle * Z_SUN) / (Z_SUN + Z_RING);
    const sunRelative = this.sunAngle - carrierAngle;

    this.sun.rotation.y = this.sunAngle;
    this.carrier.rotation.y = carrierAngle;

    // Planet spin in the carrier frame, phased so a planet gap meets a sun
    // tooth on the line of centres (and, because Zp is even, a ring tooth too).
    for (let i = 0; i < this.planets.length; i++) {
      const theta = this.planetAngles[i];
      this.planets[i].rotation.y =
        theta + Math.PI + ((theta - sunRelative) * Z_SUN) / Z_PLANET - Math.PI / Z_PLANET;
    }

    this.sprung.position.y = this.partOffset(this.sprung) - this.x;
  }

  private readonly offsets = new Map<THREE.Object3D, number>();

  private partOffset(object: THREE.Object3D): number {
    return this.offsets.get(object) ?? 0;
  }

  private applyExplode(amount: number): void {
    const e = clamp(amount, 0, 1);
    for (const part of this.parts) {
      const local = smoothstep(part.range[0], part.range[1], e);
      const y = part.baseY + part.explodeY * local;
      this.offsets.set(part.object, y);
      part.object.position.y = part.object === this.sprung ? y - this.x : y;
    }
  }

  dispose(): void {
    this.root.removeFromParent();
    this.geometries.forEach((g) => g.dispose());
    this.spring.dispose();
    this.materials.forEach((m) => m.dispose());
    this.materials.clear();
  }
}
