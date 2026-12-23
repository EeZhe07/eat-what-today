import type { Travel } from "./types";

export const WALK_KM = 1;
export const TRAIN_KM = 10;
/** 50 stands for "further is fine". It is also the widest search Google allows. */
export const DRIVE_KM = [5, 10, 20, 50];

export interface Reach {
  maxKm: number;
  nearStation: boolean;
}

export function reach(t: Travel): Reach {
  if (t.way === "walk") return { maxKm: WALK_KM, nearStation: false };
  if (t.way === "train") return { maxKm: TRAIN_KM, nearStation: true };
  return { maxKm: t.driveKm, nearStation: false };
}
