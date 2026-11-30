"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import type * as THREE from "three";

import type { TravelRoute, TravelStop } from "@/data/portfolio";
import type { LatLon } from "@/lib/geo";
import { cn, damp } from "@/lib/math";
import { GlobeScene, type GlobeData, type ScreenPoint } from "@/three/globe/GlobeScene";

const FOV = 30;
const HOVER_RADIUS = 26;

interface PointerState {
  x: number;
  y: number;
  inside: boolean;
  dragging: boolean;
  moved: number;
  /** Pending rotation (degrees) accumulated from drag events. */
  dLon: number;
  dLat: number;
  /** Set on pointer-up without movement → treated as a click by the rig. */
  clicked: boolean;
}

interface RigProps {
  data: GlobeData;
  stops: ReadonlyArray<TravelStop>;
  routes: ReadonlyArray<TravelRoute>;
  focus: LatLon;
  zoom: "focus" | "orbit";
  selectedId: string | null;
  hoveredId: string | null;
  playing: boolean;
  reducedMotion: boolean;
  /** Named `*Ref` so the React Compiler lint treats them as mutable refs. */
  pointerRef: RefObject<PointerState>;
  labelsRef: RefObject<Map<string, HTMLElement>>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}

function Rig({
  data,
  stops,
  routes,
  focus,
  zoom,
  selectedId,
  hoveredId,
  playing,
  reducedMotion,
  pointerRef,
  labelsRef,
  onHover,
  onSelect,
}: RigProps) {
  const holder = useRef<THREE.Group>(null);
  const scene = useRef<GlobeScene | null>(null);
  const distance = useRef(4.2);
  const screen = useRef<ScreenPoint>({ x: 0, y: 0, visible: false });
  const lastHover = useRef<string | null>(null);

  useEffect(() => {
    const group = holder.current;
    if (!group) return;
    const globe = new GlobeScene(data, stops, routes, focus);
    scene.current = globe;
    group.add(globe.root);
    return () => {
      globe.dispose();
      scene.current = null;
    };
  }, [data, stops, routes, focus]);

  // Selecting a stop re-centres the globe on it; clearing returns to the overview.
  useEffect(() => {
    const globe = scene.current;
    if (!globe) return;
    const stop = stops.find((item) => item.id === selectedId);
    if (stop) globe.setFocus(stop.lat - 2.5, stop.lon);
    else globe.setFocus(focus.lat, focus.lon);
  }, [selectedId, stops, focus, data]);

  useEffect(() => {
    scene.current?.setHighlight(hoveredId, selectedId);
  }, [hoveredId, selectedId, data]);

  useEffect(() => {
    if (!playing) return;
    if (reducedMotion) scene.current?.showRoutesImmediately();
    else scene.current?.playRoutes();
  }, [playing, reducedMotion, data]);

  useFrame((state, delta) => {
    const globe = scene.current;
    if (!globe) return;
    const dt = Math.min(delta, 1 / 20);
    const { width, height } = state.size;
    const aspect = width / height;

    // drag → rotation
    const p = pointerRef.current;
    if (p.dLon !== 0 || p.dLat !== 0) {
      globe.nudge(p.dLon, p.dLat);
      p.dLon = 0;
      p.dLat = 0;
    }

    // camera dolly: tight on Europe, or pulled back to show the whole sphere
    const focusDistance = Math.max(2.02, 1 + 0.7 / aspect);
    const orbitDistance = Math.max(3.5, 1 + 2.1 / aspect);
    distance.current = damp(distance.current, zoom === "focus" ? focusDistance : orbitDistance, 3.2, dt);
    // Portrait screens: pan slightly east so the whole Puglia → Eindhoven path fits.
    const pan = zoom === "focus" && aspect < 1 ? (1 - aspect) * 0.22 : 0;
    state.camera.position.set(pan, 0, distance.current);
    state.camera.lookAt(pan, 0, 0);

    globe.setPixelRatio(state.viewport.dpr, height);
    globe.update(dt, state.clock.elapsedTime);

    // labels + hover hit-testing share one projection pass
    let nearest: string | null = null;
    let best = HOVER_RADIUS;
    for (const stop of stops) {
      const point = globe.project(stop.id, state.camera, width, height, screen.current);
      const label = labelsRef.current.get(stop.id);
      if (label) {
        const emphasised = stop.role !== "STOP" || stop.id === hoveredId || stop.id === selectedId;
        label.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`;
        label.style.opacity = point.visible && emphasised ? "1" : "0";
      }
      if (point.visible && p.inside && !p.dragging) {
        const d = Math.hypot(point.x - p.x, point.y - p.y);
        if (d < best) {
          best = d;
          nearest = stop.id;
        }
      }
    }
    if (!p.dragging && nearest !== lastHover.current) {
      lastHover.current = nearest;
      onHover(nearest);
    }
    if (p.clicked) {
      p.clicked = false;
      onSelect(nearest && nearest === selectedId ? null : nearest);
    }
  });

  return <group ref={holder} />;
}

export interface TravelGlobeProps {
  stops: ReadonlyArray<TravelStop>;
  routes: ReadonlyArray<TravelRoute>;
  focus: LatLon;
  zoom: "focus" | "orbit";
  selectedId: string | null;
  hoveredId: string | null;
  /** Render loop + route animation run only while the globe is on screen. */
  active: boolean;
  reducedMotion: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}

/**
 * Interactive travel globe. Horizontal drags rotate the globe (touch keeps
 * vertical swipes for page scrolling via `touch-action: pan-y`), markers are
 * hit-tested in screen space and their labels are plain DOM nodes positioned
 * from the projected coordinates.
 */
export default function TravelGlobe(props: TravelGlobeProps) {
  const { stops, active, selectedId, hoveredId } = props;
  const [data, setData] = useState<GlobeData | null>(null);
  const [everActive, setEverActive] = useState(false);
  const labels = useRef(new Map<string, HTMLElement>());
  const pointer = useRef<PointerState>({
    x: 0,
    y: 0,
    inside: false,
    dragging: false,
    moved: 0,
    dLon: 0,
    dLat: 0,
    clicked: false,
  });

  if (active && !everActive) setEverActive(true);

  // Coastline dataset is code-split and only fetched once the globe is needed.
  useEffect(() => {
    if (!everActive) return;
    let alive = true;
    import("@/data/geo/globe.json").then((module) => {
      if (alive) setData(module.default as GlobeData);
    });
    return () => {
      alive = false;
    };
  }, [everActive]);

  const local = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top, width: rect.width };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    const { x, y } = local(event);
    p.x = x;
    p.y = y;
    p.inside = true;
    p.dragging = true;
    p.moved = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    const { x, y, width } = local(event);
    if (p.dragging) {
      const dx = x - p.x;
      const dy = y - p.y;
      p.moved += Math.abs(dx) + Math.abs(dy);
      const degreesPerPixel = (props.zoom === "focus" ? 46 : 120) / width;
      p.dLon += dx * degreesPerPixel;
      // touch: horizontal rotation only, so vertical swipes keep scrolling the page
      if (event.pointerType !== "touch") p.dLat += dy * degreesPerPixel;
    }
    p.x = x;
    p.y = y;
    p.inside = true;
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (p.dragging && p.moved < 6) p.clicked = true;
    p.dragging = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  const onPointerLeave = () => {
    pointer.current.inside = false;
  };

  return (
    <div
      className="relative h-full w-full touch-pan-y select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={onPointerLeave}
      data-cursor={hoveredId ? "SELECT" : "DRAG"}
    >
      <Canvas
        flat
        className="!absolute inset-0"
        dpr={[1, 2]}
        frameloop={active ? "always" : "never"}
        camera={{ fov: FOV, near: 0.1, far: 30, position: [0, 0, 4.2] }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
        aria-hidden="true"
      >
        {data && (
          <Rig
            {...props}
            data={data}
            playing={active}
            pointerRef={pointer}
            labelsRef={labels}
          />
        )}
      </Canvas>

      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {stops.map((stop) => (
          <span
            key={stop.id}
            ref={(node) => {
              if (node) labels.current.set(stop.id, node);
              else labels.current.delete(stop.id);
            }}
            className="absolute left-0 top-0 opacity-0 transition-opacity duration-300 will-change-transform"
          >
            <span
              className={cn(
                "telemetry absolute whitespace-nowrap border-l bg-obsidian/55 py-0.5 pl-2 pr-1.5 text-[0.62rem] leading-tight backdrop-blur-[2px]",
                // core nodes label to the right, side stops above → neighbours do not collide
                stop.role !== "STOP" ? "left-5 top-[-0.6rem]" : "bottom-3 left-3",
                stop.id === selectedId || stop.id === hoveredId || stop.role !== "STOP"
                  ? "border-amber text-titanium"
                  : "border-titanium/30 text-fog",
              )}
            >
              {stop.name.toUpperCase()}
              {stop.role !== "STOP" && <span className="block text-amber">{stop.role}</span>}
            </span>
          </span>
        ))}
      </div>

      {!data && (
        <div className="telemetry absolute inset-0 flex items-center justify-center text-ash" aria-hidden="true">
          <span className="flex items-center gap-2">
            <span className="live-dot" /> ACQUIRING COORDINATES
          </span>
        </div>
      )}
    </div>
  );
}
