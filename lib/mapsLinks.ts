import { searchWords } from "./dishes";
import { shopKey } from "./shopId";
import type { Place } from "./store";
import type { Dish, Restaurant, Travel, Way } from "./types";

const MODE: Record<Way, string> = { walk: "walking", train: "transit", drive: "driving" };

/** Opens the Google Maps app on a phone, or the website. No key and no cost. */
export function directionsUrl(shop: Restaurant, travel: Travel | null): string {
  const q = new URLSearchParams({ api: "1", destination: shop.name, destination_place_id: shopKey(shop.id) });
  if (travel) q.set("travelmode", MODE[travel.way]);
  return `https://www.google.com/maps/dir/?${q}`;
}

/** For when we can't list shops ourselves. */
export function searchUrl(dish: Dish, place: Place | null): string {
  const near = !place || place.gps ? "near me" : `near ${place.label}`;
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${searchWords(dish)} ${near}` })}`;
}

/** One shop we can't show ourselves. Google finds it by its id, or searches for the dish if the id is gone. */
export function shopUrl(dish: Dish, shopId: string): string {
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: searchWords(dish), query_place_id: shopKey(shopId) })}`;
}

export const phoneUrl = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
