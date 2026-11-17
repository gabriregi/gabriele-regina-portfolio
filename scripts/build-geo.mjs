/**
 * Generates the compact coastline / border / land-dot dataset used by the
 * travel globe (src/data/geo/globe.json) from Natural Earth data shipped in
 * the `world-atlas` package (public domain).
 *
 *   node scripts/build-geo.mjs
 *
 * Only needed if you want to change the level of detail or the detail window;
 * the generated file is committed.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { feature, mesh } from "topojson-client";

const require = createRequire(import.meta.url);
const land50 = require("world-atlas/land-50m.json");
const countries50 = require("world-atlas/countries-50m.json");
const land110 = require("world-atlas/land-110m.json");

/** High-detail window (Europe + Mediterranean rim). */
const WINDOW = { lon: [-14, 34], lat: [32, 62] };
const Q = 100; // degrees × 100 → integers

const inWindow = ([lon, lat]) =>
  lon >= WINDOW.lon[0] && lon <= WINDOW.lon[1] && lat >= WINDOW.lat[0] && lat <= WINDOW.lat[1];

/* ── Douglas–Peucker ─────────────────────────────────────────────────────── */
function simplify(points, tolerance) {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    let worst = -1;
    let dist = tolerance;
    for (let i = a + 1; i < b; i++) {
      // Closed rings start and end on the same point: fall back to the
      // distance from that point so islands do not collapse to nothing.
      const d =
        len < 1e-9
          ? Math.hypot(points[i][0] - ax, points[i][1] - ay)
          : Math.abs(dy * (points[i][0] - ax) - dx * (points[i][1] - ay)) / len;
      if (d > dist) {
        dist = d;
        worst = i;
      }
    }
    if (worst > 0) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Split a polyline into runs that satisfy `test`, then simplify each run. */
function clipRuns(line, test, tolerance, minPoints = 2) {
  const runs = [];
  let run = [];
  for (const point of line) {
    if (test(point)) run.push(point);
    else {
      if (run.length >= minPoints) runs.push(run);
      run = [];
    }
  }
  if (run.length >= minPoints) runs.push(run);
  return runs.map((r) => simplify(r, tolerance)).filter((r) => r.length >= 2);
}

/** Delta-encode a polyline as quantised integers: [x0, y0, dx1, dy1, …]. */
function encode(line) {
  const out = [];
  let px = 0;
  let py = 0;
  line.forEach(([lon, lat], i) => {
    const x = Math.round(lon * Q);
    const y = Math.round(lat * Q);
    if (i > 0 && x === px && y === py) return;
    out.push(i === 0 ? x : x - px, i === 0 ? y : y - py);
    px = x;
    py = y;
  });
  return out;
}

const lines = (multi) => (multi.type === "MultiLineString" ? multi.coordinates : [multi.coordinates]);

/* ── Lines ───────────────────────────────────────────────────────────────── */
const coast = lines(mesh(land50, land50.objects.land))
  .flatMap((l) => clipRuns(l, inWindow, 0.03))
  .map(encode)
  .filter((l) => l.length >= 4);

const borders = lines(mesh(countries50, countries50.objects.countries, (a, b) => a !== b))
  .flatMap((l) => clipRuns(l, inWindow, 0.05))
  .map(encode)
  .filter((l) => l.length >= 4);

const world = lines(mesh(land110, land110.objects.land))
  .flatMap((l) => clipRuns(l, (p) => !inWindow(p), 0.2))
  .map(encode)
  .filter((l) => l.length >= 4);

/* ── Land dots (even-odd point-in-polygon on plate carrée rings) ─────────── */
function ringsOf(topology, object) {
  const geo = feature(topology, object);
  const features = geo.type === "FeatureCollection" ? geo.features : [geo];
  const rings = [];
  for (const f of features) {
    const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const poly of polys) {
      for (const ring of poly) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [x, y] of ring) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
        rings.push({ ring, minX, maxX, minY, maxY });
      }
    }
  }
  return rings;
}

function isLand(rings, lon, lat) {
  let inside = false;
  for (const { ring, minX, maxX, minY, maxY } of rings) {
    if (lon < minX || lon > maxX || lat < minY || lat > maxY) continue;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

const rings110 = ringsOf(land110, land110.objects.land);
const rings50 = ringsOf(land50, land50.objects.land);

const dots = [];
const dotsDetail = [];
// coarse world grid (equal-area-ish: longitude step widens towards the poles)
for (let lat = -58; lat <= 82; lat += 1.7) {
  const step = 1.7 / Math.max(Math.cos((lat * Math.PI) / 180), 0.15);
  for (let lon = -180; lon < 180; lon += step) {
    if (inWindow([lon, lat])) continue;
    if (isLand(rings110, lon, lat)) dots.push(Math.round(lon * Q), Math.round(lat * Q));
  }
}
// fine grid inside the detail window
for (let lat = WINDOW.lat[0]; lat <= WINDOW.lat[1]; lat += 0.62) {
  const step = 0.62 / Math.cos((lat * Math.PI) / 180);
  for (let lon = WINDOW.lon[0]; lon <= WINDOW.lon[1]; lon += step) {
    if (isLand(rings50, lon, lat)) dotsDetail.push(Math.round(lon * Q), Math.round(lat * Q));
  }
}

const data = { q: Q, window: WINDOW, coast, borders, world, dots, dotsDetail };
const out = resolve(dirname(fileURLToPath(import.meta.url)), "../src/data/geo/globe.json");
mkdirSync(dirname(out), { recursive: true });
const json = JSON.stringify(data);
writeFileSync(out, json);

const count = (arr) => arr.reduce((n, l) => n + l.length / 2, 0);
console.log(
  `globe.json  ${(json.length / 1024).toFixed(1)} kB\n` +
    `  coast   ${coast.length} lines / ${count(coast)} pts\n` +
    `  borders ${borders.length} lines / ${count(borders)} pts\n` +
    `  world   ${world.length} lines / ${count(world)} pts\n` +
    `  dots    ${dots.length / 2} + ${dotsDetail.length / 2} detail`,
);
