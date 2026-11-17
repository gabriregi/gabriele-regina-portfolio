import { DEG } from "./math";

export interface LatLon {
  lat: number;
  lon: number;
}

const EARTH_RADIUS_KM = 6371.0088;

/** Great-circle distance (haversine), in kilometres. */
export function haversineKm(a: LatLon, b: LatLon): number {
  const dLat = (b.lat - a.lat) * DEG;
  const dLon = (b.lon - a.lon) * DEG;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Initial bearing from a → b in degrees (0° = north, clockwise). */
export function bearingDeg(a: LatLon, b: LatLon): number {
  const p1 = a.lat * DEG;
  const p2 = b.lat * DEG;
  const dl = (b.lon - a.lon) * DEG;
  const y = Math.sin(dl) * Math.cos(p2);
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  return (Math.atan2(y, x) / DEG + 360) % 360;
}

export const formatLat = (lat: number, digits = 4): string =>
  `${Math.abs(lat).toFixed(digits)}° ${lat >= 0 ? "N" : "S"}`;

export const formatLon = (lon: number, digits = 4): string =>
  `${Math.abs(lon).toFixed(digits)}° ${lon >= 0 ? "E" : "W"}`;

export const formatLatLon = (p: LatLon, digits = 4): string =>
  `${formatLat(p.lat, digits)}, ${formatLon(p.lon, digits)}`;

/**
 * Unit-sphere mapping used by the globe: lon 0 / lat 0 faces +Z, east is +X,
 * north is +Y — so "north up, east right" when viewed from +Z.
 */
export function latLonToXYZ(lat: number, lon: number, radius = 1): [number, number, number] {
  const phi = lat * DEG;
  const lam = lon * DEG;
  const c = Math.cos(phi);
  return [radius * c * Math.sin(lam), radius * Math.sin(phi), radius * c * Math.cos(lam)];
}
