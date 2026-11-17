/**
 * Design constants of the hero mechanism. Kept free of three.js imports so the
 * DOM HUD can show the real model parameters without pulling WebGL code into
 * the main bundle.
 */
export const MODULE = 0.05;
export const Z_SUN = 16;
export const Z_PLANET = 20;
export const Z_RING = 56;
/** (Z_SUN + Z_RING) / PLANET_COUNT must be an integer for even spacing. */
export const PLANET_COUNT = 3;

/** Stage reduction with the ring gear fixed: sun → carrier. */
export const GEAR_RATIO = 1 + Z_RING / Z_SUN;

/** Spring–mass–damper (mass-normalised): ẍ + 2ζωₙẋ + ωₙ²x = f */
export const NATURAL_FREQUENCY_HZ = 1.65;
export const DAMPING_RATIO = 0.17;

/** 1 scene unit ≙ 100 mm for telemetry read-outs. */
export const UNIT_TO_MM = 100;

/** Bill of materials shown as the hero resolves into its exploded view. */
export const BILL_OF_MATERIALS: ReadonlyArray<{ item: string; part: string; qty: number; note: string }> = [
  { item: "01", part: "SPRUNG MASS  m", qty: 1, note: "STRIKE TO EXCITE" },
  { item: "02", part: "COMPRESSION SPRING  k", qty: 1, note: "CLOSED ENDS" },
  { item: "03", part: "DAMPER  c", qty: 1, note: `ζ = ${DAMPING_RATIO.toFixed(2)}` },
  { item: "04", part: "CARRIER + OUTPUT", qty: 1, note: "3-ARM SPIDER" },
  { item: "05", part: `PLANET GEAR  z = ${Z_PLANET}`, qty: PLANET_COUNT, note: "INVOLUTE 20°" },
  { item: "06", part: `SUN GEAR  z = ${Z_SUN}`, qty: 1, note: "INPUT" },
  { item: "07", part: `RING GEAR  z = ${Z_RING}`, qty: 1, note: "FIXED" },
  { item: "08", part: "HOUSING FLANGE", qty: 1, note: "6× BOLT PATTERN" },
];
