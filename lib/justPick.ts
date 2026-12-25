import { pickOne } from "./matchDishes";
import { places, problemOf, type PlacesSource, type Problem } from "./places";
import { FEW_REVIEWS, rankRestaurants } from "./rankRestaurants";
import { shopKey } from "./shopId";
import { mealFor } from "./time";
import type { Budget, Diet, Dish, LatLng, Restaurant } from "./types";
import { getDish } from "./dishes";

/** Each try is one Google search, so keep it low. */
const MAX_TRIES = 4;

export interface JustPickInput {
  near: LatLng;
  maxKm: number;
  nearStation: boolean;
  budget: Budget;
  diet: Diet;
  recent: string[];
  taste?: (dishId: string) => number;
  /** Shops they liked before, from goodShops(). */
  liked?: Set<string>;
  noDishes: string[];
  noShops: string[];
  /** Set for "Not this shop": try the same dish somewhere else first. */
  keepDish?: string;
  now: { day: number; minute: number };
  random?: () => number;
  source?: PlacesSource;
}

/** When Google can't answer, we can still settle the dish. */
export type Picked = { dish: Dish; shop: Restaurant; switched: boolean } | { dish: Dish; problem: Problem };

/** Its name says so, or it was one of Google's first three answers. And people have been. */
const likely = (s: Restaurant) => (s.named || s.order < 3) && s.reviews >= FEW_REVIEWS;

export async function justPick(q: JustPickInput): Promise<Picked | null> {
  const good = (s: Restaurant) => !!q.liked?.has(s.id) || likely(s);
  const source = q.source ?? places;
  const noShops = new Set(q.noShops.map(shopKey));
  const skip = [...q.noDishes];
  let maybe: Picked | null = null;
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
    if (!dish) return maybe;
    let found: Restaurant[];
    try {
      found = await source.search(dish, q.near, { maxKm: q.maxKm, openOnly: true });
    } catch (e) {
      return maybe ?? { dish, problem: problemOf(e) };
    }
    const open = rankRestaurants(found, {
      maxKm: q.maxKm,
      nearStation: q.nearStation,
      openOnly: true,
      halalOnly: q.diet.halal,
      noPork: q.diet.noPork || q.diet.halal,
      budget: q.budget,
      now: q.now,
      liked: q.liked,
    }).filter((s) => !noShops.has(shopKey(s.id)));
    const shop = open.find(good) ?? open[0];
    if (shop) {
      const pick = { dish, shop, switched: !!q.keepDish && dish.id !== q.keepDish };
      // A shop that may not sell the dish is only a last resort, unless they asked to keep this dish.
      if (good(shop) || dish.id === q.keepDish) return pick;
      maybe ??= pick;
    }
    skip.push(dish.id);
    dish = null;
  }
  return maybe;
}
