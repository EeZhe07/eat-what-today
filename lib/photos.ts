import data from "@/data/photos.json";
import type { Dish } from "./types";

/** A photo of a dish, with the credit its licence asks for. */
export interface Photo {
  /** Our own copy, in public/dishes. Never a link to someone else's site. */
  src: string;
  title: string;
  by: string;
  /** Where we got it. */
  source: string;
  licence: string;
  licenceUrl: string;
}

/** Dish id to photo. Dishes that aren't in here show their drawing. */
export const PHOTOS = data as Record<string, Photo>;

export const photoOf = (dish: Dish): Photo | undefined => PHOTOS[dish.id];
