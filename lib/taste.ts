import { getDish } from "./dishes";
import { shopKey } from "./shopId";
import type { Verdict } from "./types";

export interface Visit {
  dishId: string;
  /** Missing when they went to find a shop on Google Maps themselves. */
  shopId?: string;
  at: number;
  /** Set when all we know is that they looked on Google Maps. */
  onMaps?: true;
  /** Not set until the person answers "Did you eat it?" */
  verdict?: Verdict;
}

const HOUR = 3600_000;
const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;
/** A bad plate rests for a month. One bad shop shouldn't ban nasi lemak forever. */
const REST = 30 * DAY;

/**
 * The visit to ask about, if any. Only ever the latest one, only once they've had
 * time to eat, and not after a week, when nobody remembers.
 */
export function visitToAsk(history: Visit[], now: number): Visit | null {
  const last = history[0];
  if (!last || last.verdict) return null;
  const age = now - last.at;
  return age >= HOUR && age <= WEEK ? last : null;
}

/**
 * Adds the newest choice. Tapping Directions then Call for the same shop is still one
 * visit. So is looking up a few things on Google Maps in a row: only the last one counts.
 */
export function addVisit(history: Visit[], visit: Visit): Visit[] {
  const last = history[0];
  const sameTrip =
    last && !last.verdict &&
    ((last.dishId === visit.dishId && last.shopId === visit.shopId) || (last.onMaps && visit.at - last.at < HOUR));
  return [visit, ...history.slice(sameTrip ? 1 : 0)].slice(0, 100);
}

/** Dishes not to repeat yet. */
export function restingDishes(history: Visit[], now: number): string[] {
  return history.filter((v) => now - v.at < (v.verdict === "bad" ? REST : WEEK)).map((v) => v.dishId);
}

/** Shops whose latest answer was this one. `name` says what counts as the same shop. */
function shopsRated(history: Visit[], wanted: Verdict, name: (shopId: string) => string): string[] {
  const latest = new Map<string, Verdict>();
  for (const v of history) {
    const key = v.shopId && name(v.shopId);
    if (key && v.verdict && !latest.has(key)) latest.set(key, v.verdict);
  }
  return [...latest].filter(([, verdict]) => verdict === wanted).map(([id]) => id);
}

/** Shops that got a thumbs down as their latest answer, for any dish. */
export const badShops = (history: Visit[]) => shopsRated(history, "bad", shopKey);

/**
 * Ids of shops they liked. An id includes the dish, so good pan mee says nothing about the
 * same shop's satay. A later bad meal there, of anything, ends it.
 */
export function goodShops(history: Visit[]): Set<string> {
  const bad = new Set(badShops(history));
  return new Set(shopsRated(history, "good", (id) => id).filter((id) => !bad.has(shopKey(id))));
}

/** Small nudges from past answers: strongest for the dish itself, lighter for its cuisine. */
export function tasteScore(history: Visit[]): (dishId: string) => number {
  const dish: Record<string, number> = {};
  const cuisine: Record<string, number> = {};
  for (const v of history) {
    if (!v.verdict) continue;
    const sign = v.verdict === "good" ? 1 : -1;
    dish[v.dishId] = (dish[v.dishId] ?? 0) + sign;
    const c = getDish(v.dishId)?.cuisine;
    if (c && c !== "other") cuisine[c] = (cuisine[c] ?? 0) + sign;
  }
  const clamp = (n: number, by: number) => Math.max(-by, Math.min(by, n));
  return (id) => clamp((dish[id] ?? 0) * 1.5, 3) + clamp((cuisine[getDish(id)?.cuisine ?? ""] ?? 0) * 0.4, 1.2);
}

/**
 * The liked dish that moved this one up: itself, or the latest liked one of the same
 * cuisine. Null when past answers didn't help it, so the screen never makes up a reason.
 */
export function becauseOf(history: Visit[], dishId: string): string | null {
  if (tasteScore(history)(dishId) <= 0) return null;
  const latest = new Map<string, Verdict>();
  for (const v of history) if (v.verdict && !latest.has(v.dishId)) latest.set(v.dishId, v.verdict);
  if (latest.has(dishId)) return latest.get(dishId) === "good" ? dishId : null;
  const cuisine = getDish(dishId)?.cuisine;
  for (const [id, verdict] of latest) if (verdict === "good" && getDish(id)?.cuisine === cuisine) return id;
  return null;
}
