import { describe, expect, it } from "vitest";
import { customDish, getDish } from "@/lib/dishes";
import type { JustPickInput } from "@/lib/justPick";
import { ANY_BUDGET, dietProblem } from "@/lib/matchDishes";
import type { PlacesSource } from "@/lib/places";
import { seeded } from "@/lib/random";
import { rankRestaurants, topShops } from "@/lib/rankRestaurants";
import { openStatus } from "@/lib/time";
import { justPick, places } from "./sample";

const near = { lat: 3.13, lng: 101.671 };
const base: JustPickInput = {
  near, maxKm: 5, nearStation: false, budget: ANY_BUDGET,
  diet: { noPork: false, vegetarian: false, halal: false, allergies: [] },
  recent: [], noDishes: [], noShops: [], now: { day: 3, minute: 750 },
};

describe("just pick for me", () => {
  it("always gives an open shop in range that respects the diet", async () => {
    const diet = { noPork: true, vegetarian: false, halal: true, allergies: ["peanut" as const] };
    for (let i = 0; i < 100; i++) {
      const got = await justPick({ ...base, diet, random: seeded("a" + i) });
      if (!got) continue;
      expect(dietProblem(got.dish, diet)).toBeNull();
      expect(got.shop.halalTagged).toBe(true);
      expect(got.shop.distanceKm).toBeLessThanOrEqual(5);
      expect(openStatus(got.shop.hours, base.now).open).toBe(true);
    }
  });
  it("nearly always finds something at lunch and at 2am", async () => {
    for (const minute of [750, 120]) {
      let hits = 0;
      for (let i = 0; i < 100; i++) if (await justPick({ ...base, now: { day: 3, minute }, random: seeded("b" + i) })) hits++;
      expect(hits, `minute ${minute}`).toBeGreaterThan(90);
    }
  });
  it("keeps the dish on 'not this shop', and says so when it has to switch", async () => {
    const first = (await justPick({ ...base, maxKm: 50, random: seeded("c") }))!;
    const next = (await justPick({ ...base, maxKm: 50, keepDish: first.dish.id, noShops: [first.shop.id] }))!;
    expect(next.dish.id).toBe(first.dish.id);
    expect(next.shop.id).not.toBe(first.shop.id);
    const all = (await places.search(first.dish, near)).map((s) => s.id);
    const other = (await justPick({ ...base, maxKm: 50, keepDish: first.dish.id, noShops: all }))!;
    expect(other.switched).toBe(true);
    expect(other.dish.id).not.toBe(first.dish.id);
  });
  it("gives up after four searches instead of running up a bill", async () => {
    let calls = 0;
    const empty: PlacesSource = { search: async () => { calls++; return []; }, get: async () => null };
    expect(await justPick({ ...base, source: empty })).toBeNull();
    expect(calls).toBe(4);
  });
});

describe("top five", () => {
  it("includes every ticked dish that has a shop", async () => {
    const dishes = ["sushi", "pan-mee", "tom-yum"].map((id) => getDish(id)!);
    const all = (await Promise.all(dishes.map((d) => places.search(d, near)))).flat();
    const top = topShops(rankRestaurants(all, { maxKm: 50, nearStation: false, openOnly: false, halalOnly: false, budget: ANY_BUDGET, now: base.now }));
    expect(top).toHaveLength(5);
    expect(new Set(top.map((s) => s.dishId)).size).toBe(3);
  });
});

it("a typed dish with odd characters still opens its shop page", async () => {
  const [shop] = await places.search(customDish("100% ~ cendol"), near);
  const id = decodeURIComponent(encodeURIComponent(shop.id));
  expect((await places.get(id, null))?.id).toBe(shop.id);
});
