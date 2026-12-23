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
    custom: true,
  };
}

export function getDish(id: string): Dish | undefined {
  if (id.startsWith(CUSTOM)) return customDish(id.slice(CUSTOM.length));
  return byId.get(id);
}
