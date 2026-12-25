import areas from "@/data/areas.json";
import { getDish } from "./dishes";
import { walkMinutes } from "./geo";
import type { Order, Place } from "./store";
import type { Strings } from "./strings";
import { becauseOf, type Visit } from "./taste";
import { hourMinute, openStatus } from "./time";
import type { Avoid, Budget, Dish, Lang, Restaurant, Travel } from "./types";

/** The name to lead with. Typed dishes only have the words the person typed. */
export const dishName = (d: Dish, lang: Lang) => (lang === "zh" && d.zh ? d.zh : d.en);
/** Empty when both languages use the same name, such as ayam gepuk. */
export const dishOtherName = (d: Dish, lang: Lang) => (d.zh && d.zh !== d.en ? (lang === "zh" ? d.en : d.zh) : "");
export const dishLine = (d: Dish, t: Strings, lang: Lang) => (d.custom ? t.dishes.customLine : lang === "zh" ? d.lineZh : d.line);

/**
 * Why we suggested it, or "" when past answers had nothing to do with it. `asked` is for
 * dishes they steered us to, such as by choosing the cuisine: then liking another one isn't why.
 */
export function likedText(history: Visit[], d: Dish, t: Strings, lang: Lang, asked = false): string {
  const id = becauseOf(history, d.id);
  if (id === d.id) return t.ate.again;
  const liked = id && !asked && getDish(id);
  return liked ? t.ate.because(dishName(liked, lang)) : "";
}

export function placeName(p: Pick<Place, "label" | "gps">, t: Strings, lang: Lang): string {
  if (p.gps) return t.where.gpsLabel;
  return (lang === "zh" && areas.find((a) => a.name === p.label)?.zh) || p.label;
}

export function travelText(travel: Travel, place: Place, t: Strings, lang: Lang): string {
  const name = placeName(place, t, lang);
  return travel.way === "drive" ? t.results.drive(travel.driveKm, name) : t.results[travel.way](name);
}

export const budgetText = (b: Budget, t: Strings) => (b.id === "custom" ? t.budget.custom(b.max) : t.budget.names[b.id]);

export function avoidText(a: Avoid, t: Strings, lang: Lang): string {
  if (!a.startsWith("dish:")) return t.craving.avoids[a as keyof typeof t.craving.avoids];
  const dish = getDish(a.slice(5));
  return dish ? dishName(dish, lang) : "";
}

export const listText = (items: string[], t: Strings) => items.join(t.comma).toLowerCase();

/** Turns a reason from dietProblem() into words. */
export function problemText(p: string, t: Strings): string {
  if (p in t.set.allergyNames) return t.set.allergyNames[p as keyof typeof t.set.allergyNames].toLowerCase();
  return p === "pork" || p === "alcohol" ? t.set.ingredients[p] : t.set.ingredients.other;
}

/** Tells the person why their settings hide a dish. */
export function blockedText(dish: Dish, problem: string, t: Strings, lang: Lang): string {
  const name = dishName(dish, lang);
  if (problem === "pork" && !dish.contains.includes("pork")) return t.dishes.soldWithPork(name);
  return t.dishes.blocked(name, problemText(problem, t));
}

export const foodText = (o: Order, t: Strings) => o.typed || (o.cuisine ? t.cuisine.names[o.cuisine] : "");

export const clock = (minute: number, t: Strings) => t.shop.clock(...hourMinute(minute));

export function hoursText(r: Restaurant, now: { day: number; minute: number }, t: Strings): string {
  if (!r.hours) return t.shop.noHours;
  const s = openStatus(r.hours, now);
  if (s.open) {
    if (s.allDay) return t.shop.openAll;
    return s.minutesLeft < 45 ? t.shop.closingSoon(clock(s.closes, t)) : t.shop.openTill(clock(s.closes, t));
  }
  if (s.opens === null || s.opensDay === null) return t.shop.closed;
  const ahead = (s.opensDay - now.day + 7) % 7;
  return t.shop.opensAt(clock(s.opens, t), ahead === 0 ? "" : ahead === 1 ? t.shop.tomorrow : t.shop.days[s.opensDay]);
}

export const priceText = (r: Restaurant, t: Strings) => (r.price ? t.shop.price(...r.price) : t.shop.noPrice);
export const ratingText = (r: Restaurant, t: Strings) => (r.reviews ? t.shop.rating(r.rating, r.reviews) : t.shop.noRating);

/** How far, in the terms that matter for how they're going. */
export function distanceText(r: Restaurant, travel: Travel | null, t: Strings): string {
  if (travel?.way === "walk" && r.distanceKm <= 1.5) return t.shop.onFoot(walkMinutes(r.distanceKm * 1000));
  const parts = Number.isFinite(r.distanceKm) ? [t.shop.distance(r.distanceKm)] : [];
  if (r.station && travel?.way !== "drive") parts.push(t.shop.walk(walkMinutes(r.station.metres), r.station.name));
  return parts.join(t.comma);
}
