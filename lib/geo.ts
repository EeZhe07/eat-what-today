import stationData from "@/data/stations.json";
import type { LatLng } from "./types";

export const STATIONS: (LatLng & { name: string })[] = stationData.stations;

export const KL = { lat: 3.139, lng: 101.6869 };
export const KLANG_VALLEY_KM = 60;

/** "Near MRT/LRT" means within this many metres, in a straight line. */
export const STATION_WALK_M = 800;

export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function nearestStation(p: LatLng): { name: string; metres: number } {
  let best = { name: "", metres: Infinity };
  for (const s of STATIONS) {
    const metres = Math.round(distanceKm(p, s) * 1000);
    if (metres < best.metres) best = { name: s.name, metres };
  }
  return best;
}

/** Streets aren't straight, so allow 30% extra, at 80 m a minute. */
export function walkMinutes(metres: number): number {
  return Math.max(1, Math.round((metres * 1.3) / 80));
}

export function offset(p: LatLng, km: number, bearing: number): LatLng {
  const dLat = (km * Math.cos(bearing)) / 111.2;
  const dLng = (km * Math.sin(bearing)) / (111.2 * Math.cos((p.lat * Math.PI) / 180));
  return { lat: p.lat + dLat, lng: p.lng + dLng };
}
