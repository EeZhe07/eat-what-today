"use client";

import { useSyncExternalStore } from "react";
import { ANY_BUDGET } from "./matchDishes";
import { HALAL_SWITCH, SAMPLE_SHOPS } from "./config";
import { readShopId } from "./shopId";
import { STRINGS } from "./strings";
import { addVisit, restingDishes, type Visit } from "./taste";
import type { Avoid, Budget, Cuisine, Diet, Flavour, Lang, LatLng, Travel, Verdict } from "./types";

export interface Place extends LatLng {
  label: string;
  /** True when it came from the phone's location. */
  gps?: boolean;
  /** When the phone last said so. Not set for an area chosen by hand. */
  at?: number;
}

export interface Order {
  cuisine: Cuisine | "any" | null;
  typed: string;
  budget: Budget | null;
  want: Flavour[];
  avoid: Avoid[];
  dishes: string[];
  /** Dishes already offered, so "show me others" doesn't repeat them. */
  seen: string[];
  seed: number;
}

export interface Pick {
  dishId: string;
  shopId: string;
  switched: boolean;
  noDishes: string[];
  noShops: string[];
  rejections: number;
}

export type How = "directions" | "call" | "delivery";

export interface State {
  lang: Lang;
  diet: Diet;
  place: Place | null;
  /** Null until they've said how they're going. */
  travel: Travel | null;
  lastBudget: Budget;
  order: Order;
  pick: Pick | null;
  decision: { dishId: string; shopId: string; how: How } | null;
  /** Where the location screen goes when it's done. */
  whereNext: string;
  /** Newest first. */
  history: Visit[];
  savedDishes: string[];
  savedShops: string[];
  /** They've added the home screen icon, or don't want the tip. Settings still has it. */
  iconTipOff: boolean;
}

export const EMPTY_ORDER: Order = {
  cuisine: null,
  typed: "",
  budget: null,
  want: [],
  avoid: [],
  dishes: [],
  seen: [],
  seed: 1,
};

const DEFAULT: State = {
  lang: "en",
  diet: { noPork: false, vegetarian: false, halal: false, allergies: [] },
  place: null,
  travel: null,
  lastBudget: ANY_BUDGET,
  order: EMPTY_ORDER,
  pick: null,
  decision: null,
  whereNext: "/",
  history: [],
  savedDishes: [],
  savedShops: [],
  iconTipOff: false,
};

// Keeps the old app name on purpose. A new key would lose what people have saved.
const KEY = "eat-what-today:1";
let state = DEFAULT;
let loaded = false;
const listeners = new Set<() => void>();

/** Drops what the prototype left behind: made-up shops, and a halal switch nobody can now turn off. */
function tidy(s: State): State {
  const real = (id: string) => SAMPLE_SHOPS || !!readShopId(id);
  return {
    ...s,
    diet: HALAL_SWITCH ? s.diet : { ...s.diet, halal: false },
    pick: s.pick && real(s.pick.shopId) ? s.pick : null,
    decision: s.decision && real(s.decision.shopId) ? s.decision : null,
    savedShops: s.savedShops.filter(real),
    // A visit to a made-up shop never happened.
    history: s.history.filter((v) => !v.shopId || real(v.shopId)),
  };
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as Partial<State>) : {};
    // First visit: follow the phone's language. After that, the person's own choice wins.
    const lang: Lang = saved.lang ?? (navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en");
    state = tidy({ ...DEFAULT, ...saved, lang });
  } catch {
    // Private mode or damaged data: start fresh.
  }
}

export function getState(): State {
  load();
  return state;
}

export function update(change: (s: State) => Partial<State>) {
  load();
  state = { ...state, ...change(state) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Can't save on this phone; the app still works until it's closed.
  }
  listeners.forEach((l) => l());
}

export const updateOrder = (change: Partial<Order> | ((o: Order) => Partial<Order>)) =>
  update((s) => ({ order: { ...s.order, ...(typeof change === "function" ? change(s.order) : change) } }));

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export const useStore = () => useSyncExternalStore(subscribe, getState, () => DEFAULT);

/** False on the server and the very first paint, before saved data is read. */
export const useReady = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/** The words for the chosen language. */
export const useT = () => STRINGS[useStore().lang];

export const recentDishes = (s: State, now = Date.now()) => restingDishes(s.history, now);

export const toggle = <T,>(list: T[], item: T): T[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

export function decide(dishId: string, shopId: string, how: How) {
  update((s) => ({
    decision: { dishId, shopId, how },
    history: addVisit(s.history, { dishId, shopId, at: Date.now() }),
  }));
}

/** We couldn't show the shop, so they went to Google Maps for it. That settles the dish too. */
export function wentToMaps(dishId: string, shopId?: string) {
  update((s) => ({ history: addVisit(s.history, { dishId, shopId, at: Date.now(), onMaps: true }) }));
}

/** The answer to "Did you eat it?" "Didn't go" means it never happened. */
export function answer(at: number, verdict: Verdict | "skipped") {
  update((s) => ({
    history:
      verdict === "skipped"
        ? s.history.filter((h) => h.at !== at)
        : s.history.map((h) => (h.at === at ? { ...h, verdict } : h)),
  }));
}
