import { STATION_WALK_M } from "./geo";
import { shopKey } from "./shopId";
import { openStatus } from "./time";
import type { Budget, Restaurant } from "./types";

export const RESULT_SIZE = 5;

/** Below this, nobody much has been, so it may be gone or not really a shop. */
export const FEW_REVIEWS = 10;

/** Minutes. Any less and they may not get there in time. */
const CLOSING_SOON = 45;

export interface ShopFilter {
  maxKm: number;
  nearStation: boolean;
  openOnly: boolean;
  /** Hide shops without a halal tag. */
  halalOnly: boolean;
  /** Hide shops that likely sell pork. */
  noPork?: boolean;
  budget: Budget;
  now: { day: number; minute: number };
  /** Shops they've eaten at and liked, from goodShops(). These come first. */
  liked?: Set<string>;
}

/** A 4.9 from 8 people shouldn't beat a 4.6 from 900. */
export function fairRating(rating: number, reviews: number): number {
  const typical = 4;
  const weight = 40;
  return (rating * reviews + typical * weight) / (reviews + weight);
}

export function passes(r: Restaurant, f: ShopFilter): boolean {
  if (r.distanceKm > f.maxKm) return false;
  if (f.nearStation && !(r.station && r.station.metres <= STATION_WALK_M)) return false;
  if (f.openOnly && !openStatus(r.hours, f.now).open) return false;
  if (f.halalOnly && !r.halalTagged) return false;
  if (f.noPork && r.likelyPork) return false;
  return true;
}

function score(r: Restaurant, f: ShopFilter): number {
  let s = fairRating(r.rating, r.reviews) * 2;
  s -= Math.min(r.distanceKm, 25) * 0.12;
  // Does it really sell the dish? Its name is the best clue, then how high Google put it.
  if (r.named) s += 1.5;
  s -= r.order * 0.08;
  if (r.reviews < FEW_REVIEWS) s -= 1;
  if (r.station) s += 0.2;
  const status = openStatus(r.hours, f.now);
  if (!status.open) s -= 3;
  else if (status.minutesLeft < CLOSING_SOON) s -= 1;
  if (r.price && (r.price[0] >= f.budget.max || (r.price[1] ?? Infinity) <= f.budget.min)) s -= 1.5;
  return s;
}

/** Their own thumbs up beats any score, as long as there's time to eat there. */
function favourite(r: Restaurant, f: ShopFilter): boolean {
  if (!f.liked?.has(r.id)) return false;
  const status = openStatus(r.hours, f.now);
  return status.open && status.minutesLeft >= CLOSING_SOON;
}

/** Filters and sorts best first. A shop that came up for two dishes is still in here twice. */
export function rankRestaurants(list: Restaurant[], f: ShopFilter): Restaurant[] {
  const seen = new Set<string>();
  return list
    .filter((r) => passes(r, f))
    .map((r) => ({ r, s: score(r, f), first: favourite(r, f) }))
    .sort((a, b) => Number(b.first) - Number(a.first) || b.s - a.s)
    .filter(({ r }) => !seen.has(r.id) && seen.add(r.id))
    .map(({ r }) => r);
}

/** Best few overall, each shop once, but every ticked dish gets its best shop in if there is one. */
export function topShops(ranked: Restaurant[], size = RESULT_SIZE): Restaurant[] {
  const keep = new Map<string, Restaurant>();
  const add = (r: Restaurant) => keep.has(shopKey(r.id)) || keep.set(shopKey(r.id), r);
  const dishes = new Set<string>();
  for (const r of ranked) {
    if (!dishes.has(r.dishId)) add(r);
    dishes.add(r.dishId);
  }
  for (const r of ranked) if (keep.size < size) add(r);
  const chosen = new Set(keep.values());
  return ranked.filter((r) => chosen.has(r)).slice(0, size);
}

/**
 * When nothing is within reach: the closest shop for a dish that passes every other
 * filter. Uses the search we already paid for, so it costs nothing extra.
 */
export function nearestShop(list: Restaurant[], dishId: string, f: ShopFilter): Restaurant | null {
  const rest = { ...f, maxKm: Infinity, nearStation: false };
  return (
    list
      .filter((r) => r.dishId === dishId && passes(r, rest))
      .sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? null
  );
}
