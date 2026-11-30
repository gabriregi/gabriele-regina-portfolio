"use client";

import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import { clamp, damp, lerp, smoothstep } from "@/lib/math";
import { getScrollVelocity } from "@/lib/scroll";
import { appStore, heroRuntime } from "@/lib/store";
import { MechAssembly } from "@/three/mech/MechAssembly";

const FOV = 28;
const TAN_HALF_FOV = Math.tan((FOV * Math.PI) / 360);
const MODEL_DIAMETER = 3.7;

interface PointerState {
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  speed: number;
  vy: number;
  active: boolean;
}

interface CameraState {
  azimuth: number;
  elevation: number;
  distance: number;
  targetY: number;
  offsetX: number;
  offsetY: number;
  initialised: boolean;
}

/**
 * Mounts the imperative MechAssembly into the R3F scene and drives it every
 * frame from pointer velocity, scroll depth and the intro timeline.
 * React never re-renders during animation — all state lives in refs.
 */
function Rig({ reducedMotion, light }: { reducedMotion: boolean; light: boolean }) {
  const holder = useRef<THREE.Group>(null);
  const assembly = useRef<MechAssembly | null>(null);
  const pointer = useRef<PointerState>({ x: 0.3, y: -0.1, lastX: 0.3, lastY: -0.1, speed: 0, vy: 0, active: false });
  const cameraState = useRef<CameraState>({
    azimuth: 0,
    elevation: 0.5,
    distance: 14,
    targetY: 1,
    offsetX: 0,
    offsetY: 0,
    initialised: false,
  });
  const announced = useRef(false);

  useEffect(() => {
    const group = holder.current;
    if (!group) return;
    const model = new MechAssembly();
    assembly.current = model;
    group.add(model.root);
    return () => {
      model.dispose();
      assembly.current = null;
    };
  }, []);

  useEffect(() => {
    assembly.current?.setTheme(light);
  }, [light]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const p = pointer.current;
      p.x = (event.clientX / window.innerWidth) * 2 - 1;
      p.y = (event.clientY / window.innerHeight) * 2 - 1;
      if (!p.active) {
        p.lastX = p.x;
        p.lastY = p.y;
        p.active = true;
      }
    };
    const onDown = () => {
      // A click/tap anywhere while the hero is in view "strikes" the mass.
      if (heroRuntime.scroll < 0.85) heroRuntime.impulse += 1.7;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useFrame((state, delta) => {
    const model = assembly.current;
    if (!model) return;

    const dt = clamp(delta, 1 / 240, 1 / 20);
    const { width, height } = state.size;
    const aspect = width / height;
    const wide = aspect > 1.05;

    /* ── pointer velocity (viewport-heights per second, low-pass filtered) ── */
    const p = pointer.current;
    const vx = (((p.x - p.lastX) / 2) * aspect) / dt;
    const vy = (p.y - p.lastY) / 2 / dt;
    p.lastX = p.x;
    p.lastY = p.y;
    p.speed = damp(p.speed, Math.hypot(vx, vy), 10, dt);
    p.vy = damp(p.vy, vy, 10, dt);

    /* ── choreography inputs ── */
    const scroll = heroRuntime.scroll;
    const intro = heroRuntime.intro;
    const scrollExplode = smoothstep(0.06, 0.9, scroll);
    const explode = Math.max(1 - smoothstep(0, 0.72, intro), scrollExplode);
    const reveal = Math.min(smoothstep(0.38, 1, intro), 1 - smoothstep(0.08, 0.7, scroll));

    const impulse = heroRuntime.impulse;
    heroRuntime.impulse = 0;

    model.setLineWidth(0.55 * state.viewport.dpr + 0.3);
    const telemetry = model.update(dt, {
      time: state.clock.elapsedTime,
      pointerSpeed: p.speed,
      pointerVy: p.vy,
      scrollVelocity: getScrollVelocity(),
      impulse,
      reveal,
      explode,
      reducedMotion,
    });
    heroRuntime.displacementMm = telemetry.displacementMm;
    heroRuntime.velocityMmS = telemetry.velocityMmS;
    heroRuntime.sunRpm = telemetry.sunRpm;
    heroRuntime.carrierRpm = telemetry.carrierRpm;

    /* ── camera: orbit + dolly + lens shift ── */
    const extent = model.extent(explode);
    const modelHeight = extent.maxY - extent.minY;
    const fill = wide ? lerp(0.66, 0.8, scrollExplode) : lerp(0.4, 0.6, scrollExplode);
    const widthFill = wide ? lerp(0.38, 0.5, scrollExplode) : 0.84;
    const distance = Math.max(
      modelHeight / fill / (2 * TAN_HALF_FOV),
      MODEL_DIAMETER / widthFill / (2 * TAN_HALF_FOV * aspect),
    );

    const drift = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.22) * 0.09;
    const introSwing = (1 - smoothstep(0, 1, intro)) * -1.1;
    const targetAzimuth = 0.62 + drift + introSwing + (reducedMotion ? 0 : p.x * 0.34) - scrollExplode * 0.5;
    const targetElevation = lerp(0.5, 0.42, scrollExplode) - (reducedMotion ? 0 : p.y * 0.1);
    const targetOffsetX = wide ? lerp(-0.285, 0, smoothstep(0.02, 0.62, scroll)) : 0;
    const targetOffsetY = wide ? lerp(0.01, -0.02, scrollExplode) : lerp(0.19, 0.04, scrollExplode);

    const cam = cameraState.current;
    const snap = !cam.initialised;
    const ease = (current: number, target: number, lambda: number) =>
      snap ? target : damp(current, target, lambda, dt);
    cam.azimuth = ease(cam.azimuth, targetAzimuth, 3.2);
    cam.elevation = ease(cam.elevation, targetElevation, 3.2);
    cam.distance = ease(cam.distance, distance, 4.5);
    cam.targetY = ease(cam.targetY, (extent.maxY + extent.minY) / 2, 4.5);
    cam.offsetX = ease(cam.offsetX, targetOffsetX, 5);
    cam.offsetY = ease(cam.offsetY, targetOffsetY, 5);
    cam.initialised = true;

    const camera = state.camera as THREE.PerspectiveCamera;
    const cosEl = Math.cos(cam.elevation);
    camera.position.set(
      Math.sin(cam.azimuth) * cosEl * cam.distance,
      cam.targetY + Math.sin(cam.elevation) * cam.distance,
      Math.cos(cam.azimuth) * cosEl * cam.distance,
    );
    camera.lookAt(0, cam.targetY, 0);
    camera.setViewOffset(width, height, cam.offsetX * width, cam.offsetY * height, width, height);

    if (!announced.current) {
      announced.current = true;
      appStore.set({ heroReady: true });
    }
  });

  return <group ref={holder} />;
}

/** Procedural studio — no HDRI download, baked once into a PMREM cube. */
function Studio() {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={3.4} color="#ffffff" position={[0, 8, 0]} scale={[10, 10, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={6} color="#fff0dc" position={[-8, 3, 4]} scale={[9, 1.6, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={2.6} color="#dfe7ff" position={[8, 3.5, 3]} scale={[7, 3.5, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={11} color="#f59e0b" position={[4.5, 0.8, -8]} scale={[6, 1, 1]} target={[0, 1, 0]} />
        <Lightformer form="ring" intensity={2.4} color="#ffffff" position={[-1, 2.5, 9]} scale={3.2} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.1} color="#f59e0b" position={[0, -6, 0]} scale={[12, 12, 1]} target={[0, 1, 0]} />
      </Environment>
      <directionalLight position={[-5, 7, 6]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[5, 1.5, -6]} intensity={2.6} color="#f59e0b" />
    </>
  );
}

interface HeroCanvas3DProps {
  /** Render loop runs only while the hero is on screen. */
  active: boolean;
  reducedMotion: boolean;
  onContextLost?: () => void;
}

export default function HeroCanvas3D({ active, reducedMotion, onContextLost }: HeroCanvas3DProps) {
  const [maxDpr, setMaxDpr] = useState(1.75);
  const { resolvedTheme } = useTheme();

  return (
    <Canvas
      className="!absolute inset-0"
      style={{ pointerEvents: "none" }}
      frameloop={active ? "always" : "never"}
      dpr={[1, maxDpr]}
      camera={{ fov: FOV, near: 0.5, far: 120, position: [6, 6, 14] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", () => onContextLost?.(), { once: true });
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setMaxDpr((value) => Math.max(1, value - 0.5))}
        onIncline={() => setMaxDpr((value) => Math.min(1.75, value + 0.25))}
      />
      <Studio />
      <Rig reducedMotion={reducedMotion} light={resolvedTheme === "light"} />
    </Canvas>
  );
}
