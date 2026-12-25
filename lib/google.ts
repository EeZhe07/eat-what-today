import { searchWords } from "./dishes";
import type { Dish, LatLng, Period, Restaurant } from "./types";
import { makeShopId } from "./shopId";

/** Asking for more than these can move a search to a dearer price. */
export const FIELDS = [
  "id", "displayName", "shortFormattedAddress", "location", "types", "primaryType", "businessStatus",
  "rating", "userRatingCount", "priceRange", "regularOpeningHours.periods",
  "currentOpeningHours.periods", "currentOpeningHours.specialDays",
  "nationalPhoneNumber", "websiteUri", "googleMapsUri", "attributions",
];

interface GoogleDate { year: number; month: number; day: number }
interface Point { day?: number; hour?: number; minute?: number; date?: GoogleDate }
interface GooglePeriod { open?: Point; close?: Point }
interface Money { currencyCode?: string; units?: string }

/** The parts of a Google place we ask for. Anything can be missing. */
export interface GooglePlace {
  id: string;
  displayName?: { text?: string };
  shortFormattedAddress?: string;
  location?: { latitude: number; longitude: number };
  types?: string[];
  primaryType?: string;
  businessStatus?: string;
  rating?: number;
  userRatingCount?: number;
  priceRange?: { startPrice?: Money; endPrice?: Money };
  regularOpeningHours?: { periods?: GooglePeriod[] };
  currentOpeningHours?: { periods?: GooglePeriod[]; specialDays?: { date?: GoogleDate }[] };
  nationalPhoneNumber?: string;
  websiteUri?: string;
  googleMapsUri?: string;
  attributions?: { provider?: string; providerUri?: string }[];
}

/** A shop before we know where the person is. */
export type Shop = Omit<Restaurant, "distanceKm" | "station" | "named" | "likelyPork"> & { kinds: string[] };

export function searchBody(dish: Dish, near: LatLng, maxKm: number, openNow: boolean) {
  return {
    textQuery: searchWords(dish),
    languageCode: "en",
    regionCode: "MY",
    pageSize: 20,
    openNow,
    locationBias: {
      circle: {
        center: { latitude: near.lat, longitude: near.lng },
        // 50 km is the widest Google allows.
        radius: Math.min(50, Math.max(1, maxKm)) * 1000,
      },
    },
  };
}

const DAY = 1440;
const minutes = (p: Point) => (p.hour ?? 0) * 60 + (p.minute ?? 0);
const dayNumber = (d: GoogleDate) => Date.UTC(d.year, d.month - 1, d.day) / 86_400_000;

/** Adds one stretch of opening hours, cut up if it runs through a whole extra day. */
function add(week: Period[][], day: number, open: number, close: number) {
  while (close >= 2 * DAY) {
    week[day].push({ open, close: DAY });
    day = (day + 1) % 7;
    open = 0;
    close -= DAY;
  }
  week[day].push({ open, close });
}

/** The usual week, with public holidays and other special days in the next week swapped in. */
export function weekHours(p: GooglePlace): Period[][] | null {
  const usual = p.regularOpeningHours?.periods;
  if (!usual?.length) return null;
  const week: Period[][] = Array.from({ length: 7 }, () => []);
  for (const { open, close } of usual) {
    if (!open) continue;
    if (!close) return week.map(() => [{ open: 0, close: DAY }]); // Always open has no closing time.
    const day = open.day ?? 0;
    const nights = ((close.day ?? 0) - day + 7) % 7;
    add(week, day, minutes(open), nights * DAY + minutes(close));
  }
  for (const { date } of p.currentOpeningHours?.specialDays ?? []) {
    if (!date) continue;
    const start = dayNumber(date) * DAY;
    const day = new Date(start * 60_000).getUTCDay();
    week[day] = [];
    for (const { open, close } of p.currentOpeningHours?.periods ?? []) {
      if (!open?.date) continue;
      const from = dayNumber(open.date) * DAY + minutes(open);
      const to = close?.date ? dayNumber(close.date) * DAY + minutes(close) : from + 7 * DAY;
      if (from <= start && to >= start + DAY) week[day].push({ open: 0, close: DAY });
      else if (from >= start && from < start + DAY) week[day].push({ open: from - start, close: to - start });
    }
  }
  return week.map((d) => d.sort((a, b) => a.open - b.open));
}

function price(p: GooglePlace): Restaurant["price"] {
  const { startPrice, endPrice } = p.priceRange ?? {};
  if (!startPrice || startPrice.currencyCode !== "MYR") return null;
  return [Number(startPrice.units ?? 0), endPrice ? Number(endPrice.units ?? 0) : null];
}

/** Null when it isn't somewhere you can go and eat. */
export function toShop(p: GooglePlace, dishId: string, order = 0): Shop | null {
  if (!p.id || !p.displayName?.text || !p.location) return null;
  if (p.businessStatus && p.businessStatus !== "OPERATIONAL") return null;
  return {
    id: makeShopId(dishId, p.id),
    dishId,
    name: p.displayName.text,
    address: p.shortFormattedAddress ?? "",
    location: { lat: p.location.latitude, lng: p.location.longitude },
    rating: p.rating ?? 0,
    reviews: p.userRatingCount ?? 0,
    price: price(p),
    phone: p.nationalPhoneNumber ?? null,
    hours: weekHours(p),
    website: p.websiteUri ?? null,
    mapsUrl: p.googleMapsUri ?? null,
    credits: (p.attributions ?? []).flatMap((a) => (a.provider ? [{ name: a.provider, url: a.providerUri ?? null }] : [])),
    kinds: p.types ?? [],
    halalTagged: !!p.types?.includes("halal_restaurant"),
    order,
    sample: false,
  };
}
