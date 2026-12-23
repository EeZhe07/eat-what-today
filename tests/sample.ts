import { justPick as pick, type JustPickInput } from "@/lib/justPick";
import { samplePlaces } from "@/lib/samplePlaces";
import type { Dish, LatLng } from "@/lib/types";

/** Tests use made-up shops, so they never spend a Google search. */
export const places = {
  get: samplePlaces.get,
  search: (dish: Dish, near: LatLng) => samplePlaces.search(dish, near, { maxKm: 50, openOnly: false }),
};

export async function justPick(q: JustPickInput) {
  const got = await pick({ source: samplePlaces, ...q });
  if (got && "problem" in got) throw new Error(got.problem);
  return got;
}
