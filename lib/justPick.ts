import { pickOne } from "./matchDishes";
import { places, type PlacesSource } from "./places";
import { rankRestaurants } from "./rankRestaurants";
import { mealFor } from "./time";
import type { Budget, Diet, Dish, LatLng, Restaurant } from "./types";
import { getDish } from "./dishes";

/** Each try is one paid search once real data is connected, so keep it low. */
const MAX_TRIES = 4;

export interface JustPickInput {
  near: LatLng;
  maxKm: number;
  nearStation: boolean;
  budget: Budget;
  diet: Diet;
  recent: string[];
  taste?: (dishId: string) => number;
  noDishes: string[];
  noShops: string[];
  /** Set for "Not this shop": try the same dish somewhere else first. */
  keepDish?: string;
  now: { day: number; minute: number };
  random?: () => number;
  source?: PlacesSource;
}

export async function justPick(
  q: JustPickInput,
): Promise<{ dish: Dish; shop: Restaurant; switched: boolean } | null> {
  const source = q.source ?? places;
  const skip = [...q.noDishes];
  let dish = q.keepDish ? (getDish(q.keepDish) ?? null) : null;

  for (let i = 0; i < MAX_TRIES; i++) {
    dish ??= pickOne({
      cuisine: "any",
      budget: q.budget,
      want: [],
      avoid: [],
      diet: q.diet,
      meal: mealFor(q.now.minute),
      recent: q.recent,
      taste: q.taste,
      skip,
      random: q.random,
    });
    if (!dish) return null;
    const shop = rankRestaurants(await source.search(dish, q.near), {
      maxKm: q.maxKm,
      nearStation: q.nearStation,
      openOnly: true,
      halalOnly: q.diet.halal,
      budget: q.budget,
      now: q.now,
    }).find((s) => !q.noShops.includes(s.id));
    if (shop) return { dish, shop, switched: !!q.keepDish && dish.id !== q.keepDish };
    skip.push(dish.id);
    dish = null;
  }
  return null;
}
