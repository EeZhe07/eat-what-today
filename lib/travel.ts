import { distanceKm, STATIONS } from "./geo";
import type { LatLng, Travel } from "./types";

export const WALK_KM = 1;
export const TRAIN_KM = 10;
/** 50 stands for "further is fine". It is also the widest search Google allows. */
export const DRIVE_KM = [5, 10, 20, 50];

/** Outside Klang Valley there is no MRT or LRT, so going by train only makes sense near a station. */
export function trainNear(p: LatLng): boolean {
  return STATIONS.some((s) => distanceKm(p, s) <= TRAIN_KM);
}

/** False when they go by train and are now somewhere with no MRT or LRT, such as on a trip to Ipoh. */
export function canGo(travel: Travel, p: LatLng): boolean {
  return travel.way !== "train" || trainNear(p);
}

export interface Reach {
  maxKm: number;
  nearStation: boolean;
}

export function reach(t: Travel): Reach {
  if (t.way === "walk") return { maxKm: WALK_KM, nearStation: false };
  if (t.way === "train") return { maxKm: TRAIN_KM, nearStation: true };
  return { maxKm: t.driveKm, nearStation: false };
}
