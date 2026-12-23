import data from "@/data/photos.json";
import type { Cuisine, Dish } from "./types";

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

/** The dish whose photo stands for each kind of food. "Anything" shows a few side by side. */
export const CUISINE_DISHES: Record<Cuisine | "any", string[]> = {
  chinese: ["dim-sum"],
  malay: ["nasi-lemak"],
  indian: ["thosai"],
  western: ["margherita-pizza"],
  japanese: ["sushi"],
  korean: ["bibimbap"],
  thai: ["tom-yum"],
  any: ["satay", "ramen", "fish-and-chips"],
};
