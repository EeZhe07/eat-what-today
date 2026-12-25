import data from "@/data/dishes.json";
import type { Dish } from "./types";

export const DISHES = data as unknown as Dish[];

const byId = new Map(DISHES.map((d) => [d.id, d]));
const CUSTOM = "custom:";

/** A dish the person typed that we have no information about. */
export function customDish(text: string): Dish {
  // "~" separates the parts of a sample shop id, so it can't be in a name.
  const name = text.replace(/~/g, " ").trim().slice(0, 40);
  return {
    id: CUSTOM + name.toLowerCase(),
    en: name.charAt(0).toUpperCase() + name.slice(1),
    zh: "",
    ms: "",
    cuisine: "other",
    kind: "plate",
    flavours: [],
    price: [10, 40],
    meals: ["breakfast", "lunch", "dinner", "supper"],
    contains: [],
    vegetarian: false,
    // Screens show a "we don't know this one" note instead.
    line: "",
    lineZh: "",
    signs: [name.toLowerCase()],
    custom: true,
  };
}

/** The words we search Google with. */
export const searchWords = (dish: Dish) => dish.search ?? dish.en;

/** Does the shop's name, or what Google calls it ("ramen_restaurant"), mention the dish? */
export function saysDish(dish: Dish, name: string, kinds: string[]): boolean {
  // After an "@" comes where it is, not what it sells: "Red Card Cafe @ Medan Sate".
  const text = ` ${name.split("@")[0].replaceAll("&", " & ")} ${kinds.join(" ").replaceAll("_", " ")} `.toLowerCase().replace(/[^\p{L}\p{N}&]+/gu, " ");
  // Whole words, except in Chinese, which has no spaces.
  return dish.signs.some((s) => text.includes(/^[\x00-\x7f]+$/.test(s) ? ` ${s} ` : s));
}

export function getDish(id: string): Dish | undefined {
  if (id.startsWith(CUSTOM)) return customDish(id.slice(CUSTOM.length));
  return byId.get(id);
}
