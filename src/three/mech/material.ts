import * as THREE from "three";

/**
 * Wireframe → metallic PBR material.
 *
 * A MeshStandardMaterial (full PBR: IBL reflections, tone mapping) patched via
 * onBeforeCompile so that a horizontal "scan front" sweeps through the
 * assembly: below the front fragments render as brushed metal, above it as a
 * hidden-line CAD blueprint (dark fill + feature edges), with a glowing amber
 * band at the transition.
 *
 *   uReveal = 0 → pure blueprint        uReveal = 1 → pure metal
 *
 * All materials share the same uniform objects, so the whole assembly is
 * driven by mutating a handful of values per frame.
 */
export interface SharedUniforms {
  uReveal: THREE.IUniform<number>;
  /** World-space Y range the scan front travels through (min, max). */
  uScan: THREE.IUniform<THREE.Vector2>;
  uTime: THREE.IUniform<number>;
  /** Half line width in device pixels. */
  uLine: THREE.IUniform<number>;
  uFill: THREE.IUniform<THREE.Vector3>;
  uGlow: THREE.IUniform<THREE.Vector3>;
  /** Strength of "shaded with edges" darkening in metal mode (0–1). */
  uEdgeDarken: THREE.IUniform<number>;
}

/** Display-space (sRGB) colour triplet from a hex string — used post tone mapping. */
export function srgb(hex: string): THREE.Vector3 {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export function createSharedUniforms(): SharedUniforms {
  return {
    uReveal: { value: 0 },
    uScan: { value: new THREE.Vector2(-1, 4) },
    uTime: { value: 0 },
    uLine: { value: 1 },
    uFill: { value: srgb("#0b0b0e") },
    uGlow: { value: srgb("#f59e0b") },
    uEdgeDarken: { value: 0.55 },
  };
}

export interface BlueprintMetalOptions {
  /** Base colour of the metal (hex). */
  color: string;
  roughness: number;
  metalness?: number;
  /** Blueprint line colour (hex). */
  line: string;
  /** Blueprint line opacity 0–1. */
  lineAlpha?: number;
  envMapIntensity?: number;
  /** Adds machined micro-variation to roughness (lathe-turned look). */
  machined?: number;
}

const VERTEX_PARS = /* glsl */ `
attribute vec3 aBary;
attribute vec3 aIso;
varying vec3 vBary;
varying vec3 vIso;
varying vec3 vWPos;
varying vec3 vOPos;
`;

const VERTEX_MAIN = /* glsl */ `
vBary = aBary;
vIso = aIso;
vOPos = transformed;
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

const FRAGMENT_PARS = /* glsl */ `
varying vec3 vBary;
varying vec3 vIso;
varying vec3 vWPos;
varying vec3 vOPos;
uniform float uReveal;
uniform vec2 uScan;
uniform float uTime;
uniform float uLine;
uniform vec3 uFill;
uniform vec3 uGlow;
uniform float uEdgeDarken;
uniform vec3 uLineColor;
uniform float uLineAlpha;
uniform float uMachined;

float gr_edge(vec3 coord, float width) {
  vec3 fw = fwidth(coord) + 1e-6;
  vec3 a = smoothstep(fw * (width - 0.5), fw * (width + 0.5), coord);
  return 1.0 - min(min(a.x, a.y), a.z);
}

float gr_hash(float n) {
  return fract(sin(n * 127.1) * 43758.5453123);
}
`;

/* Concentric tool marks: roughness varies in thin rings around the part axis,
   faded out where the rings would alias (derivative-based). */
const FRAGMENT_ROUGHNESS = /* glsl */ `
{
  float ringCoord = length(vOPos.xz) * 84.0;
  float fade = 1.0 - smoothstep(0.3, 0.8, fwidth(ringCoord));
  float ring = gr_hash(floor(ringCoord)) - 0.5;
  roughnessFactor = clamp(roughnessFactor + ring * uMachined * fade, 0.045, 1.0);
}
`;

const FRAGMENT_COMPOSITE = /* glsl */ `
{
  float gr_h = (vWPos.y - uScan.x) / max(uScan.y - uScan.x, 1e-4);
  float gr_wobble = 0.010 * sin(vWPos.x * 7.0 + uTime * 1.9) + 0.008 * sin(vWPos.z * 9.0 - uTime * 1.3);
  float gr_front = mix(-0.10, 1.10, uReveal);
  float gr_d = gr_h + gr_wobble - gr_front;              // < 0 metal, > 0 blueprint
  float gr_metal = 1.0 - smoothstep(-0.012, 0.012, gr_d);

  float gr_feature = gr_edge(vBary, uLine);
  float gr_iso = gr_edge(vIso, uLine * 0.85);

  vec3 gr_pbr = gl_FragColor.rgb;
  vec3 gr_shaded = mix(gr_pbr, gr_pbr * 0.22, gr_feature * uEdgeDarken);

  float gr_lum = dot(gr_pbr, vec3(0.299, 0.587, 0.114));
  vec3 gr_fill = uFill + vec3(gr_lum) * 0.085;
  float gr_line = max(gr_feature, gr_iso * 0.5) * uLineAlpha;
  vec3 gr_blueprint = mix(gr_fill, uLineColor, gr_line);

  vec3 gr_color = mix(gr_blueprint, gr_shaded, gr_metal);

  float gr_band = exp(-(gr_d * gr_d) / (2.0 * 0.016 * 0.016));
  float gr_active = smoothstep(0.0, 0.03, uReveal) * (1.0 - smoothstep(0.97, 1.0, uReveal));
  gr_color += uGlow * gr_band * gr_active * (0.22 + 0.9 * max(gr_feature, gr_iso));

  gl_FragColor.rgb = gr_color;
}
`;

const PROGRAM_KEY = "gr-blueprint-metal-v1";

export function createBlueprintMetalMaterial(
  options: BlueprintMetalOptions,
  shared: SharedUniforms,
): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(options.color),
    metalness: options.metalness ?? 1,
    roughness: options.roughness,
    envMapIntensity: options.envMapIntensity ?? 1,
  });

  const lineColor = { value: srgb(options.line) };
  const lineAlpha = { value: options.lineAlpha ?? 0.9 };
  const machined = { value: options.machined ?? 0 };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, {
      uLineColor: lineColor,
      uLineAlpha: lineAlpha,
      uMachined: machined,
    });

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_PARS}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${VERTEX_MAIN}`);

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_PARS}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${FRAGMENT_ROUGHNESS}`)
      .replace("#include <colorspace_fragment>", `#include <colorspace_fragment>\n${FRAGMENT_COMPOSITE}`);
  };
  material.customProgramCacheKey = () => PROGRAM_KEY;
  // Exposed so the assembly can re-ink the blueprint phase for the light theme.
  material.userData.lineColor = lineColor;
  material.userData.darkLine = srgb(options.line);

  return material;
}
