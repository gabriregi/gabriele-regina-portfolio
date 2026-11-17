import type { ReactNode } from "react";

import type { FallbackKind } from "@/data/MEDIA_MANIFEST";
import { gearPath, springPath } from "@/lib/gear2d";
import { cn, hashString, mulberry32, r2 } from "@/lib/math";

/**
 * Seeded procedural placeholders — engineering blueprints and abstract mesh
 * visuals rendered as inline SVG. Deterministic (seed = media id), so server
 * and client markup are identical and every slot looks distinct. Nothing is
 * fetched: a slot can never show a broken image.
 */

const T = "#E4E4E7";
const A = "#F59E0B";
const TAU = Math.PI * 2;

type Rng = () => number;
type Generator = (rng: Rng, w: number, h: number) => ReactNode;

const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min);
const pick = (rng: Rng, min: number, max: number) => Math.floor(between(rng, min, max + 1));

function polyline(points: Array<[number, number]>, close = false): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${r2(x)} ${r2(y)}`).join("") + (close ? "Z" : "");
}

/* ── ENGINEERING ─────────────────────────────────────────────────────────── */

const gear: Generator = (rng, w, h) => {
  const size = Math.min(w, h);
  const z1 = pick(rng, 16, 24);
  const z2 = pick(rng, 9, 13);
  const r1 = size * between(rng, 0.27, 0.33);
  const rr = (r1 * z2) / z1;
  const cx = w * between(rng, 0.36, 0.44);
  const cy = h * between(rng, 0.5, 0.58);
  const a = between(rng, -0.9, -0.2);
  const gx = cx + (r1 + rr) * Math.cos(a);
  const gy = cy + (r1 + rr) * Math.sin(a);
  const phase2 = a + Math.PI + (a * z1 - Math.PI) / z2;
  const bolts = pick(rng, 5, 8);

  return (
    <>
      <g stroke={A} strokeOpacity="0.5" strokeWidth="0.75" strokeDasharray="12 4 2 4">
        <path d={`M${r2(cx - r1 * 1.35)} ${r2(cy)}H${r2(cx + r1 * 1.35)}M${r2(cx)} ${r2(cy - r1 * 1.35)}V${r2(cy + r1 * 1.35)}`} />
        <path d={`M${r2(cx)} ${r2(cy)}L${r2(gx)} ${r2(gy)}`} />
      </g>
      <path d={gearPath(cx, cy, r1, z1)} strokeOpacity="0.9" />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(r1)} strokeOpacity="0.3" strokeDasharray="3 4" />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(r1 * 0.62)} strokeOpacity="0.55" />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(r1 * 0.16)} stroke={A} />
      {Array.from({ length: bolts }, (_, i) => {
        const b = (i * TAU) / bolts;
        return (
          <circle
            key={i}
            cx={r2(cx + r1 * 0.4 * Math.cos(b))}
            cy={r2(cy + r1 * 0.4 * Math.sin(b))}
            r={r2(r1 * 0.07)}
            strokeOpacity="0.7"
          />
        );
      })}
      <path d={gearPath(gx, gy, rr, z2, { phase: phase2 })} stroke={A} />
      <circle cx={r2(gx)} cy={r2(gy)} r={r2(rr * 0.24)} strokeOpacity="0.8" />
      {/* diameter dimension */}
      <path
        d={`M${r2(cx - r1)} ${r2(cy + r1 * 1.22)}H${r2(cx + r1)}`}
        stroke={A}
        strokeWidth="0.75"
        markerStart="url(#gr-arrow-amber)"
        markerEnd="url(#gr-arrow-amber)"
      />
      <path
        d={`M${r2(cx - r1)} ${r2(cy + r1 * 0.2)}V${r2(cy + r1 * 1.3)}M${r2(cx + r1)} ${r2(cy + r1 * 0.2)}V${r2(cy + r1 * 1.3)}`}
        stroke={A}
        strokeOpacity="0.45"
        strokeWidth="0.75"
      />
    </>
  );
};

const schematic: Generator = (rng, w, h) => {
  const top = h * 0.3;
  const blocks = pick(rng, 3, 4);
  const bw = (w - 110) / blocks - 22;
  const bh = Math.min(46, h * 0.14);
  const xs = Array.from({ length: blocks }, (_, i) => 62 + i * (bw + 22));
  const ground = h * 0.84;
  const mx = w * between(rng, 0.24, 0.34);
  const massY = h * 0.54;
  const lit = pick(rng, 0, blocks - 1);
  const ringing = between(rng, 15, 21);

  return (
    <>
      {xs.map((x, i) => (
        <g key={i}>
          <rect x={r2(x)} y={r2(top - bh / 2)} width={r2(bw)} height={r2(bh)} rx="3" stroke={i === lit ? A : T} strokeOpacity="0.9" />
          <path d={`M${r2(x + 8)} ${r2(top)}H${r2(x + bw - 8)}`} strokeOpacity="0.25" strokeDasharray="2 3" />
          <path d={`M${r2(x - 22)} ${r2(top)}H${r2(x - 2)}`} strokeOpacity="0.75" markerEnd="url(#gr-arrow)" />
        </g>
      ))}
      <path
        d={`M${r2(xs[blocks - 1] + bw)} ${r2(top)}H${r2(w - 26)}V${r2(top + bh * 1.5)}H${r2(xs[0] - 22)}V${r2(top + 6)}`}
        strokeOpacity="0.5"
        markerEnd="url(#gr-arrow)"
      />
      {/* spring–damper element */}
      <path d={`M${r2(mx - 60)} ${r2(ground)}H${r2(mx + 60)}`} strokeOpacity="0.85" />
      <rect x={r2(mx - 60)} y={r2(ground)} width="120" height="8" fill="url(#gr-hatch)" stroke="none" />
      <path d={springPath(mx - 24, massY + 30, ground, 5, 11)} stroke={A} />
      <path
        d={`M${r2(mx + 24)} ${r2(massY + 30)}V${r2(massY + 30 + (ground - massY - 30) * 0.35)}M${r2(mx + 13)} ${r2(massY + 30 + (ground - massY - 30) * 0.35)}H${r2(mx + 35)}M${r2(mx + 11)} ${r2(massY + 30 + (ground - massY - 30) * 0.25)}V${r2(massY + 30 + (ground - massY - 30) * 0.75)}H${r2(mx + 37)}V${r2(massY + 30 + (ground - massY - 30) * 0.25)}M${r2(mx + 24)} ${r2(massY + 30 + (ground - massY - 30) * 0.75)}V${r2(ground)}`}
        strokeOpacity="0.85"
      />
      <rect x={r2(mx - 46)} y={r2(massY - 10)} width="92" height="40" rx="3" strokeOpacity="0.95" />
      <path d={`M${r2(mx)} ${r2(massY - 16)}V${r2(massY - 46)}`} stroke={A} markerEnd="url(#gr-arrow-amber)" />
      {/* response curve */}
      <path d={`M${r2(w * 0.56)} ${r2(h * 0.52)}V${r2(ground)}H${r2(w - 30)}`} strokeOpacity="0.6" />
      <path
        d={polyline(
          Array.from({ length: 40 }, (_, i): [number, number] => {
            const t = i / 39;
            const y = Math.exp(-3.2 * t) * Math.cos(t * ringing);
            return [w * 0.56 + t * (w * 0.44 - 30), (h * 0.52 + ground) / 2 - y * (ground - h * 0.52) * 0.42];
          }),
        )}
        stroke={A}
        strokeWidth="1.4"
      />
    </>
  );
};

const mesh: Generator = (rng, w, h) => {
  const n = 17;
  const fx = between(rng, 3.2, 5.4);
  const fy = between(rng, 2.6, 4.8);
  const p1 = between(rng, 0, TAU);
  const p2 = between(rng, 0, TAU);
  const bx = between(rng, -0.2, 0.2);
  const by = between(rng, -0.2, 0.2);
  const point = (i: number, j: number): [number, number] => {
    const x = i / (n - 1) - 0.5;
    const y = j / (n - 1) - 0.5;
    const bump = Math.exp(-((x - bx) ** 2 + (y - by) ** 2) / 0.045);
    const z = 0.32 * Math.sin(fx * x + p1) * Math.cos(fy * y + p2) + 0.85 * bump;
    return [w / 2 + (x - y) * w * 0.47, h * 0.6 + (x + y) * h * 0.25 - z * h * 0.22];
  };
  const rows = Array.from({ length: n }, (_, i) => polyline(Array.from({ length: n }, (_, j) => point(i, j))));
  const cols = Array.from({ length: n }, (_, j) => polyline(Array.from({ length: n }, (_, i) => point(i, j))));
  const peak = point(Math.round((bx + 0.5) * (n - 1)), Math.round((by + 0.5) * (n - 1)));

  return (
    <>
      <circle cx={r2(peak[0])} cy={r2(peak[1])} r={r2(Math.min(w, h) * 0.36)} fill="url(#gr-glow)" stroke="none" />
      <g strokeOpacity="0.42" strokeWidth="0.8">
        {rows.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g stroke={A} strokeOpacity="0.62" strokeWidth="0.8">
        {cols.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <circle cx={r2(peak[0])} cy={r2(peak[1])} r="3.5" fill={A} stroke="none" />
      <path d={`M${r2(peak[0])} ${r2(peak[1])}L${r2(peak[0] + 34)} ${r2(peak[1] - 30)}H${r2(peak[0] + 78)}`} stroke={A} strokeWidth="0.75" />
    </>
  );
};

/* ── FIGHTS ──────────────────────────────────────────────────────────────── */

const impact: Generator = (rng, w, h) => {
  const cx = w * between(rng, 0.36, 0.64);
  const cy = h * between(rng, 0.38, 0.6);
  const base = Math.min(w, h) * 0.07;
  const tilt = between(rng, -0.75, -0.45);
  const diag = Math.hypot(w, h);
  const slash = (offset: number): string => {
    const nx = Math.cos(tilt + Math.PI / 2) * offset;
    const ny = Math.sin(tilt + Math.PI / 2) * offset;
    return `M${r2(cx + nx - Math.cos(tilt) * diag)} ${r2(cy + ny - Math.sin(tilt) * diag)}L${r2(cx + nx + Math.cos(tilt) * diag)} ${r2(cy + ny + Math.sin(tilt) * diag)}`;
  };

  return (
    <>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(base * 4.4)} fill="url(#gr-glow)" stroke="none" />
      <path d={slash(-base * 1.5)} stroke={A} strokeOpacity="0.16" strokeWidth={r2(base * 1.5)} strokeLinecap="butt" />
      <path d={slash(base * 2.6)} stroke={A} strokeOpacity="0.09" strokeWidth={r2(base * 0.7)} strokeLinecap="butt" />
      <path d={slash(-base * 0.7)} stroke={A} strokeOpacity="0.85" strokeWidth="1.2" />
      <path d={slash(base * 2.2)} strokeOpacity="0.4" strokeWidth="0.8" />
      {Array.from({ length: 7 }, (_, i) => (
        <circle
          key={i}
          cx={r2(cx)}
          cy={r2(cy)}
          r={r2(base * Math.pow(1.52, i))}
          stroke={i === 2 ? A : T}
          strokeOpacity={r2(0.9 - i * 0.11)}
          strokeDasharray={i % 3 === 1 ? "2 5" : undefined}
        />
      ))}
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i * TAU) / 28 + between(rng, -0.03, 0.03);
        const r0 = base * between(rng, 2.3, 3.2);
        const r1 = r0 + base * between(rng, 0.5, 2.4);
        return (
          <path
            key={i}
            d={`M${r2(cx + r0 * Math.cos(a))} ${r2(cy + r0 * Math.sin(a))}L${r2(cx + r1 * Math.cos(a))} ${r2(cy + r1 * Math.sin(a))}`}
            strokeOpacity={r2(between(rng, 0.25, 0.8))}
          />
        );
      })}
      <circle cx={r2(cx)} cy={r2(cy)} r="3" fill={A} stroke="none" />
      <path
        d={`M${r2(cx - base * 7 * Math.cos(tilt))} ${r2(cy - base * 7 * Math.sin(tilt))}L${r2(cx - base * 1.5 * Math.cos(tilt))} ${r2(cy - base * 1.5 * Math.sin(tilt))}`}
        stroke={A}
        strokeWidth="1.4"
        markerEnd="url(#gr-arrow-amber)"
      />
    </>
  );
};

const ring: Generator = (rng, w, h) => {
  const size = Math.min(w, h) * 0.68;
  const x0 = (w - size) / 2;
  const y0 = (h - size) / 2;
  const cx = w / 2;
  const cy = h / 2;
  const steps = Array.from({ length: 5 }, (): [number, number] => [
    cx + between(rng, -0.3, 0.3) * size,
    cy + between(rng, -0.3, 0.3) * size,
  ]);

  return (
    <>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(size * 0.55)} fill="url(#gr-glow)" stroke="none" />
      {[0, 0.035, 0.07, 0.105].map((inset, i) => (
        <rect
          key={inset}
          x={r2(x0 + inset * size)}
          y={r2(y0 + inset * size)}
          width={r2(size * (1 - inset * 2))}
          height={r2(size * (1 - inset * 2))}
          strokeOpacity={i === 0 ? 0.95 : 0.4}
          stroke={i === 3 ? A : T}
        />
      ))}
      {[
        [x0, y0],
        [x0 + size, y0],
        [x0, y0 + size],
        [x0 + size, y0 + size],
      ].map(([px, py], i) => (
        <rect key={i} x={r2(px - 7)} y={r2(py - 7)} width="14" height="14" fill={i === 0 ? A : "#0B0B0E"} stroke={i === 0 ? A : T} />
      ))}
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(size * 0.14)} strokeOpacity="0.5" strokeDasharray="3 4" />
      <path d={`M${r2(x0)} ${r2(y0)}L${r2(x0 + size)} ${r2(y0 + size)}M${r2(x0 + size)} ${r2(y0)}L${r2(x0)} ${r2(y0 + size)}`} strokeOpacity="0.16" />
      <path d={polyline(steps)} stroke={A} strokeWidth="1.2" strokeDasharray="5 4" markerEnd="url(#gr-arrow-amber)" />
      {steps.slice(0, -1).map(([px, py], i) => (
        <circle key={i} cx={r2(px)} cy={r2(py)} r="3" fill="#0B0B0E" stroke={A} />
      ))}
    </>
  );
};

/* ── TRAVELS ─────────────────────────────────────────────────────────────── */

const topo: Generator = (rng, w, h) => {
  const hills = Array.from({ length: 2 }, (_, k) => ({
    x: w * (k === 0 ? between(rng, 0.24, 0.42) : between(rng, 0.6, 0.78)),
    y: h * (k === 0 ? between(rng, 0.52, 0.72) : between(rng, 0.26, 0.46)),
    radius: Math.min(w, h) * between(rng, 0.34, 0.5),
    harmonics: [2, 3, 4, 5].map((n) => ({ n, a: between(rng, 0.03, 0.11), p: between(rng, 0, TAU) })),
  }));
  const contour = (hill: (typeof hills)[number], level: number): string => {
    const points: Array<[number, number]> = [];
    for (let i = 0; i < 56; i++) {
      const t = (i / 56) * TAU;
      let radius = hill.radius * level;
      for (const hmc of hill.harmonics) radius *= 1 + hmc.a * Math.sin(hmc.n * t + hmc.p + level * 1.7);
      points.push([hill.x + radius * Math.cos(t), hill.y + radius * Math.sin(t) * 0.82]);
    }
    return polyline(points, true);
  };
  const [a, b] = hills;
  const mid: [number, number] = [(a.x + b.x) / 2 + between(rng, -30, 30), (a.y + b.y) / 2 - between(rng, 20, 60)];

  return (
    <>
      <circle cx={r2(b.x)} cy={r2(b.y)} r={r2(b.radius * 0.8)} fill="url(#gr-glow)" stroke="none" />
      {hills.map((hill, k) => (
        <g key={k} strokeWidth="0.85">
          {[0.14, 0.27, 0.4, 0.54, 0.68, 0.83, 1].map((level, i) => (
            <path
              key={level}
              d={contour(hill, level)}
              stroke={i === 2 && k === 1 ? A : T}
              strokeOpacity={r2(0.7 - i * 0.075)}
              strokeDasharray={i % 4 === 3 ? "2 4" : undefined}
            />
          ))}
        </g>
      ))}
      <path
        d={`M${r2(a.x)} ${r2(a.y)}Q${r2(mid[0])} ${r2(mid[1])} ${r2(b.x)} ${r2(b.y)}`}
        stroke={A}
        strokeWidth="1.4"
        strokeDasharray="6 5"
      />
      <circle cx={r2(a.x)} cy={r2(a.y)} r="4" fill="#0B0B0E" stroke={A} strokeWidth="1.4" />
      <path d={`M${r2(b.x)} ${r2(b.y - 7)}L${r2(b.x + 6)} ${r2(b.y + 5)}H${r2(b.x - 6)}Z`} fill={A} stroke="none" />
      <path d={`M${r2(b.x + 9)} ${r2(b.y - 9)}L${r2(b.x + 30)} ${r2(b.y - 30)}H${r2(b.x + 70)}`} stroke={A} strokeWidth="0.75" />
    </>
  );
};

const skyline: Generator = (rng, w, h) => {
  const ground = h * 0.8;
  const buildings: Array<{ x: number; width: number; height: number }> = [];
  let x = 18;
  while (x < w - 40) {
    const width = between(rng, 16, 44);
    buildings.push({ x, width, height: h * between(rng, 0.12, 0.5) });
    x += width + between(rng, 2, 9);
  }
  const tallest = buildings.reduce((best, b) => (b.height > best.height ? b : best), buildings[0]);
  const sunX = w * between(rng, 0.62, 0.84);
  const sunY = h * between(rng, 0.16, 0.3);

  return (
    <>
      <circle cx={r2(sunX)} cy={r2(sunY)} r={r2(Math.min(w, h) * 0.3)} fill="url(#gr-glow)" stroke="none" />
      <circle cx={r2(sunX)} cy={r2(sunY)} r={r2(Math.min(w, h) * 0.07)} stroke={A} />
      <circle cx={r2(sunX)} cy={r2(sunY)} r={r2(Math.min(w, h) * 0.11)} stroke={A} strokeOpacity="0.4" strokeDasharray="2 5" />
      {buildings.map((b, i) => {
        const top = ground - b.height;
        const isTallest = b === tallest;
        const floors = Math.max(2, Math.floor(b.height / 13));
        return (
          <g key={i} stroke={isTallest ? A : T} strokeOpacity={isTallest ? 1 : 0.8}>
            <rect x={r2(b.x)} y={r2(top)} width={r2(b.width)} height={r2(b.height)} fill="#0B0B0E" />
            {i % 2 === 0 &&
              Array.from({ length: floors - 1 }, (_, f) => (
                <path
                  key={f}
                  d={`M${r2(b.x + 3)} ${r2(top + ((f + 1) * b.height) / floors)}H${r2(b.x + b.width - 3)}`}
                  strokeOpacity="0.28"
                />
              ))}
            {i % 3 === 1 && (
              <path d={`M${r2(b.x + b.width / 2)} ${r2(top)}V${r2(top - 16)}`} strokeOpacity="0.7" />
            )}
          </g>
        );
      })}
      <path d={`M10 ${r2(ground)}H${w - 10}`} strokeOpacity="0.9" />
      <rect x="10" y={r2(ground)} width={w - 20} height="9" fill="url(#gr-hatch)" stroke="none" />
      <path
        d={`M${r2(tallest.x + tallest.width + 10)} ${r2(ground - tallest.height)}V${r2(ground)}`}
        stroke={A}
        strokeWidth="0.75"
        markerStart="url(#gr-arrow-amber)"
        markerEnd="url(#gr-arrow-amber)"
      />
    </>
  );
};

/* ── LIFE & COOKING ──────────────────────────────────────────────────────── */

const plate: Generator = (rng, w, h) => {
  const cx = w * between(rng, 0.46, 0.54);
  const cy = h * between(rng, 0.48, 0.54);
  const radius = Math.min(w, h) * 0.37;
  const blob = (bx: number, by: number, br: number): string => {
    const phase = between(rng, 0, TAU);
    const points: Array<[number, number]> = [];
    for (let i = 0; i < 28; i++) {
      const t = (i / 28) * TAU;
      const rad = br * (1 + 0.18 * Math.sin(3 * t + phase) + 0.1 * Math.sin(5 * t + phase * 2));
      points.push([bx + rad * Math.cos(t), by + rad * Math.sin(t)]);
    }
    return polyline(points, true);
  };
  const swirl = Array.from({ length: 70 }, (_, i): [number, number] => {
    const t = i / 69;
    const ang = t * TAU * 2.2 + 1;
    return [cx + radius * 0.55 * t * Math.cos(ang), cy + radius * 0.55 * t * Math.sin(ang)];
  });
  const items = Array.from({ length: pick(rng, 3, 5) }, () => {
    const ang = between(rng, 0, TAU);
    const dist = radius * between(rng, 0.12, 0.42);
    return { x: cx + dist * Math.cos(ang), y: cy + dist * Math.sin(ang), r: radius * between(rng, 0.1, 0.2) };
  });

  return (
    <>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(radius * 1.25)} fill="url(#gr-glow)" stroke="none" />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(radius)} strokeOpacity="0.95" />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(radius * 0.93)} strokeOpacity="0.3" />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(radius * 0.7)} strokeOpacity="0.55" strokeDasharray="2 4" />
      <path d={polyline(swirl)} stroke={A} strokeOpacity="0.75" strokeWidth="1.3" />
      {items.map((item, i) => (
        <path key={i} d={blob(item.x, item.y, item.r)} strokeOpacity="0.85" fill={i === 0 ? "url(#gr-hatch-amber)" : "none"} stroke={i === 0 ? A : T} />
      ))}
      <g stroke={A} strokeOpacity="0.5" strokeWidth="0.75" strokeDasharray="12 4 2 4">
        <path d={`M${r2(cx - radius * 1.2)} ${r2(cy)}H${r2(cx + radius * 1.2)}M${r2(cx)} ${r2(cy - radius * 1.2)}V${r2(cy + radius * 1.2)}`} />
      </g>
      <path
        d={`M${r2(items[0].x)} ${r2(items[0].y)}L${r2(cx + radius * 0.95)} ${r2(cy - radius * 1.05)}H${r2(cx + radius * 1.3)}`}
        stroke={A}
        strokeWidth="0.75"
      />
      <circle cx={r2(items[0].x)} cy={r2(items[0].y)} r="2.5" fill={A} stroke="none" />
    </>
  );
};

const wave: Generator = (rng, w, h) => {
  const mid = h / 2;
  const bars = 54;
  const f1 = between(rng, 2, 4);
  const f2 = between(rng, 6, 11);
  const p = between(rng, 0, TAU);
  const amplitude = (t: number) =>
    Math.abs(Math.sin(t * Math.PI)) * (0.55 + 0.3 * Math.sin(t * TAU * f1 + p) + 0.15 * Math.sin(t * TAU * f2));
  const curve = Array.from({ length: 90 }, (_, i): [number, number] => {
    const t = i / 89;
    return [24 + t * (w - 48), mid - Math.sin(t * TAU * f1 + p) * Math.sin(t * Math.PI) * h * 0.2];
  });

  return (
    <>
      <circle cx={r2(w / 2)} cy={r2(mid)} r={r2(Math.min(w, h) * 0.45)} fill="url(#gr-glow)" stroke="none" />
      <path d={`M16 ${r2(mid)}H${w - 16}`} strokeOpacity="0.3" strokeDasharray="2 5" />
      {Array.from({ length: bars }, (_, i) => {
        const t = (i + 0.5) / bars;
        const half = Math.max(2, amplitude(t) * h * 0.3);
        const bx = 24 + t * (w - 48);
        return (
          <path
            key={i}
            d={`M${r2(bx)} ${r2(mid - half)}V${r2(mid + half)}`}
            strokeWidth="2.2"
            strokeOpacity={r2(0.3 + amplitude(t) * 0.6)}
            strokeLinecap="round"
          />
        );
      })}
      <path d={polyline(curve)} stroke={A} strokeWidth="1.5" />
      <path d={`M24 ${r2(h * 0.86)}H${w - 24}`} strokeOpacity="0.5" />
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d={`M${r2(24 + (i * (w - 48)) / 12)} ${r2(h * 0.86)}v${i % 4 === 0 ? 7 : 4}`} strokeOpacity="0.5" />
      ))}
    </>
  );
};

const GENERATORS: Record<FallbackKind, Generator> = {
  gear,
  schematic,
  mesh,
  impact,
  ring,
  topo,
  skyline,
  plate,
  wave,
};

interface ProceduralVisualProps {
  kind: FallbackKind;
  /** Deterministic seed (use the media id). */
  seed: string;
  /** width / height of the drawing area. */
  aspect?: number;
  title?: string;
  className?: string;
}

export function ProceduralVisual({ kind, seed, aspect = 1, title, className }: ProceduralVisualProps) {
  const w = 400;
  const h = Math.round(400 / aspect);
  const rng = mulberry32(hashString(`${kind}:${seed}`));
  const drawing = GENERATORS[kind](rng, w, h);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("block h-full w-full", className)}
      fill="none"
      stroke={T}
      strokeWidth="1"
      strokeLinejoin="round"
      strokeLinecap="round"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={title ? `Procedural placeholder — ${title}` : "Procedural placeholder"}
    >
      <rect width={w} height={h} fill="#0B0B0E" stroke="none" />
      <rect width={w} height={h} fill="url(#gr-grid)" stroke="none" />
      {drawing}
      <g stroke={T} strokeOpacity="0.3">
        <path d={`M8 22V8H22M${w - 22} 8H${w - 8}V22M8 ${h - 22}V${h - 8}H22M${w - 22} ${h - 8}H${w - 8}V${h - 22}`} />
      </g>
    </svg>
  );
}
