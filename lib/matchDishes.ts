import { DISHES } from "./dishes";
import type { Avoid, Budget, Cuisine, Diet, Dish, Flavour, Meal } from "./types";

/** A plain number, because Infinity does not survive being saved as JSON. */
export const NO_LIMIT = 100000;

export const BUDGETS: Budget[] = [
  { id: "u15", min: 0, max: 15 },
  { id: "15-30", min: 15, max: 30 },
  { id: "30-60", min: 30, max: 60 },
  { id: "60-100", min: 60, max: 100 },
  { id: "o100", min: 100, max: NO_LIMIT },
  { id: "any", min: 0, max: NO_LIMIT },
];
export const ANY_BUDGET = BUDGETS[5];

export const LIST_SIZE = 8;
const ENOUGH = 6;

export interface DishQuery {
  cuisine: Cuisine | "any";
  budget: Budget;
  want: Flavour[];
  avoid: Avoid[];
  diet: Diet;
  meal: Meal;
  /** Dish ids eaten or picked recently. */
  recent?: string[];
  /** Nudges from past thumbs up and down. */
  taste?: (dishId: string) => number;
  /** Dish ids already shown or rejected in this session. */
  skip?: string[];
  random?: () => number;
}

export interface DishMatch {
  dish: Dish;
  score: number;
  /** Set when the dish is outside the chosen budget and only fills a short list. */
  offBudget?: "cheaper" | "pricier";
}

/** Diet and allergies. Nothing may ever override this. */
export function dietProblem(dish: Dish, diet: Diet): string | null {
  if ((diet.noPork || diet.halal) && (dish.contains.includes("pork") || dish.soldWithPork)) return "pork";
  if (diet.halal && dish.contains.includes("alcohol")) return "alcohol";
  const allergy = diet.allergies.find((a) => dish.contains.includes(a));
  if (allergy) return allergy;
  if (diet.vegetarian && !dish.vegetarian && !dish.custom) return "meat or fish";
  return null;
}

export function isAvoided(dish: Dish, avoid: Avoid[]): boolean {
  return avoid.some((a) => {
    if (a.startsWith("dish:")) return a.slice(5) === dish.id;
    switch (a) {
      case "rice":
      case "noodles":
        return dish.kind === a;
      case "soupy":
        return dish.kind === "soup" || dish.flavours.includes("soupy");
      case "seafood":
      case "beef":
        return dish.contains.includes(a);
      default:
        return dish.flavours.includes(a as Flavour);
    }
  });
}

function budgetFit(dish: Dish, b: Budget): "in" | "cheaper" | "pricier" {
  const [lo, hi] = dish.price;
  if (lo >= b.max) return "pricier";
  if (hi <= b.min) return "cheaper";
  return "in";
}

/** How much of the dish's usual price range sits inside the budget, 0 to 1. */
function overlap(dish: Dish, b: Budget): number {
  const [lo, hi] = dish.price;
  return Math.max(0, Math.min(hi, b.max) - Math.max(lo, b.min)) / (hi - lo);
}

export function matchDishes(q: DishQuery): DishMatch[] {
  const random = q.random ?? Math.random;
  const skip = new Set(q.skip ?? []);
  const recent = new Set(q.recent ?? []);

  const all: DishMatch[] = DISHES.filter(
    (d) =>
      !dietProblem(d, q.diet) &&
      !isAvoided(d, q.avoid) &&
      !skip.has(d.id) &&
      (q.cuisine === "any" || d.cuisine === q.cuisine),
  ).map((dish) => {
    const fit = budgetFit(dish, q.budget);
    const wanted = q.want.filter((w) => dish.flavours.includes(w)).length;
    let score = wanted * 4;
    if (q.want.length && !wanted) score -= 4;
    if (fit === "in" && q.budget.id !== "any") score += 2 * overlap(dish, q.budget);
    if (dish.meals.includes(q.meal)) score += 2;
    if (recent.has(dish.id)) score -= 6;
    score += q.taste?.(dish.id) ?? 0;
    score += random() * 1.5;
    return fit === "in" ? { dish, score } : { dish, score, offBudget: fit };
  });

  const byScore = (a: DishMatch, b: DishMatch) => b.score - a.score;
  const inBudget = spread(all.filter((m) => !m.offBudget).sort(byScore), q.cuisine === "any");
  if (inBudget.length >= ENOUGH) return inBudget.slice(0, LIST_SIZE);

  // Short list: top up with the closest prices, clearly labelled on screen.
  const gap = (m: DishMatch) =>
    m.offBudget === "pricier" ? m.dish.price[0] - q.budget.max : q.budget.min - m.dish.price[1];
  const near = all.filter((m) => m.offBudget).sort((a, b) => gap(a) - gap(b) || byScore(a, b));
  return [...inBudget, ...near.slice(0, ENOUGH - inBudget.length)];
}

/** With no cuisine chosen, keep any one cuisine from filling the list. */
function spread(sorted: DishMatch[], on: boolean): DishMatch[] {
  if (!on) return sorted;
  const count: Record<string, number> = {};
  const first: DishMatch[] = [];
  const later: DishMatch[] = [];
  for (const m of sorted) {
    count[m.dish.cuisine] = (count[m.dish.cuisine] ?? 0) + 1;
    (count[m.dish.cuisine] <= 2 ? first : later).push(m);
  }
  return [...first, ...later];
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Finds dishes by name in English, Chinese or Malay. */
export function findByText(text: string): Dish[] {
  const t = norm(text);
  if (!t) return [];
  const names = (d: Dish) => [d.en, d.zh, d.ms].map(norm);
  const exact = DISHES.filter((d) => names(d).includes(t));
  if (exact.length) return exact;
  return DISHES.filter((d) => names(d).some((n) => n.includes(t)));
}

/** One dish for "Just pick for me", chosen by chance from the best few. */
export function pickOne(q: DishQuery): Dish | null {
  const recent = new Set(q.recent ?? []);
  const list = matchDishes(q).filter((m) => !m.offBudget);
  const fresh = list.filter((m) => !recent.has(m.dish.id));
  const pool = (fresh.length ? fresh : list).slice(0, 5);
  if (!pool.length) return null;
  return pool[Math.floor((q.random ?? Math.random)() * pool.length)].dish;
}
