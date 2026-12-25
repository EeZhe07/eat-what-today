import { SAMPLE_SHOPS } from "./config";
import { getDish, saysDish } from "./dishes";
import { distanceKm, nearestStation, STATION_WALK_M } from "./geo";
import type { Shop } from "./google";
import { samplePlaces } from "./samplePlaces";
import { makeShopId, readShopId } from "./shopId";
import type { Dish, LatLng, Restaurant } from "./types";

export interface SearchOptions {
  maxKm: number;
  /** Ask only for shops open right now. */
  openOnly: boolean;
}

/** Where restaurants come from: Google, or made-up ones for working on the screens. */
export interface PlacesSource {
  search(dish: Dish, near: LatLng, options: SearchOptions): Promise<Restaurant[]>;
  get(id: string, near: LatLng | null): Promise<Restaurant | null>;
}

/** limit: today's searches are used up. setup: the key is missing or refused. down: anything else. */
export type Problem = "limit" | "setup" | "down";

export class PlacesError extends Error {
  constructor(readonly problem: Problem) {
    super(problem);
  }
}

export const problemOf = (e: unknown): Problem => (e instanceof PlacesError ? e.problem : "down");

async function ask<T>(path: string, body?: object): Promise<T> {
  let data: (T & { problem?: Problem }) | null = null;
  try {
    const res = await fetch(path, body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    data = await res.json();
  } catch {
    // Offline, or our own server is down.
  }
  if (!data || data.problem) throw new PlacesError(data?.problem ?? "down");
  return data;
}

/**
 * Answers for the current visit only, so going back a screen doesn't use another search.
 * This lives in the page's memory: closing or reloading the app clears it.
 */
const KEEP_MS = 30 * 60_000;
const recent = new Map<string, { at: number; answer: Promise<unknown> }>();

function once<T>(key: string, get: () => Promise<T>): Promise<T> {
  const old = recent.get(key);
  if (old && Date.now() - old.at < KEEP_MS) return old.answer as Promise<T>;
  const answer = get();
  recent.set(key, { at: Date.now(), answer });
  answer.catch(() => recent.delete(key));
  return answer;
}

function locate({ kinds, ...shop }: Shop, near: LatLng | null): Restaurant {
  const station = nearestStation(shop.location);
  const dish = getDish(shop.dishId);
  return {
    ...shop,
    named: !!dish && saysDish(dish, shop.name, kinds),
    // Chinese dishes that still show with "No pork" on are vegetarian, so those shops are fine.
    likelyPork: dish?.cuisine !== "chinese" && !shop.halalTagged && kinds.some((k) => /^(chinese|cantonese)_/.test(k)),
    distanceKm: near ? distanceKm(near, shop.location) : Infinity,
    station: station.metres <= STATION_WALK_M ? station : null,
  };
}

/** About 100 m. Close enough to search, without handing over an exact spot. */
const blur = (n: number) => Math.round(n * 1000) / 1000;

export const googlePlaces: PlacesSource = {
  async search(dish, near, { maxKm, openOnly }) {
    const body = { dish: dish.id, lat: blur(near.lat), lng: blur(near.lng), maxKm, openOnly };
    const { shops } = await once(JSON.stringify(body), () => ask<{ shops: Shop[] }>("/api/shops", body));
    for (const shop of shops) once(`shop ${readShopId(shop.id)?.placeId}`, async () => ({ shop }));
    return shops.map((s) => locate(s, near));
  },
  async get(id, near) {
    const read = readShopId(id);
    if (!read) return null;
    const { shop } = await once(`shop ${read.placeId}`, () => ask<{ shop: Shop | null }>(`/api/shops/${read.placeId}`));
    return shop && locate({ ...shop, id: makeShopId(read.dishId, read.placeId), dishId: read.dishId }, near);
  },
};

export const places: PlacesSource = SAMPLE_SHOPS ? samplePlaces : googlePlaces;
