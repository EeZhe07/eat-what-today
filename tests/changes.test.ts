import { describe, expect, it } from "vitest";
import areas from "@/data/areas.json";
import { DISHES, getDish } from "@/lib/dishes";
import { blockedText, distanceText, dishLine, dishName, likedText, placeName, problemText, travelText } from "@/lib/format";
import { ANY_BUDGET, dietProblem, matchDishes, pickOne, type DishQuery } from "@/lib/matchDishes";
import { seeded } from "@/lib/random";
import { nearestShop, passes, type ShopFilter } from "@/lib/rankRestaurants";
import { STRINGS } from "@/lib/strings";
import { addVisit, badShops, becauseOf, restingDishes, tasteScore, visitToAsk, type Visit } from "@/lib/taste";
import { openStatus } from "@/lib/time";
import { reach, TRAIN_KM, WALK_KM } from "@/lib/travel";
import type { Diet } from "@/lib/types";
import { justPick, places } from "./sample";

const kajang = areas.find((a) => a.name === "Kajang")!;
const free: Diet = { noPork: false, vegetarian: false, halal: false, allergies: [] };
const lunch = { day: 3, minute: 750 };
const H = 3600_000;
const D = 24 * H;
const now = 1_800_000_000_000;

describe("how are you going", () => {
  it("turns each answer into a search area", () => {
    expect(reach({ way: "walk", driveKm: 20 })).toEqual({ maxKm: WALK_KM, nearStation: false });
    expect(reach({ way: "train", driveKm: 20 })).toEqual({ maxKm: TRAIN_KM, nearStation: true });
    expect(reach({ way: "drive", driveKm: 20 })).toEqual({ maxKm: 20, nearStation: false });
  });
  it("just pick works on foot in every area", async () => {
    const hits = await Promise.all(
      areas.flatMap((area) =>
        Array.from({ length: 20 }, (_, i) =>
          justPick({ near: area, ...reach({ way: "walk", driveKm: 5 }), budget: ANY_BUDGET, diet: free, recent: [], noDishes: [], noShops: [], now: lunch, random: seeded(area.name + i) }),
        ),
      ),
    );
    for (const h of hits) if (h) expect(h.shop.distanceKm).toBeLessThanOrEqual(WALK_KM);
    expect(hits.filter(Boolean).length / hits.length).toBeGreaterThan(0.85);
  });
});

describe("nearest shop when nothing is in reach", () => {
  it("is open, outside the limit, and truly the closest", async () => {
    const f: ShopFilter = { ...reach({ way: "walk", driveKm: 5 }), openOnly: true, halalOnly: false, budget: ANY_BUDGET, now: lunch };
    let checked = 0;
    for (const d of DISHES) {
      const all = await places.search(d, kajang);
      if (all.some((s) => passes(s, f))) continue;
      const near = nearestShop(all, d.id, f);
      if (!near) continue;
      checked++;
      expect(near.distanceKm).toBeGreaterThan(WALK_KM);
      expect(openStatus(near.hours, lunch).open).toBe(true);
      for (const s of all) if (openStatus(s.hours, lunch).open) expect(s.distanceKm).toBeGreaterThanOrEqual(near.distanceKm);
    }
    expect(checked).toBeGreaterThan(3);
  });
  it("still respects the halal filter", async () => {
    const all = await places.search(getDish("satay")!, kajang);
    const near = nearestShop(all, "satay", { maxKm: 1, nearStation: false, openOnly: false, halalOnly: true, budget: ANY_BUDGET, now: lunch });
    expect(near?.halalTagged).toBe(true);
  });
});

describe("did you eat it", () => {
  const visit = (v: Partial<Visit>): Visit => ({ dishId: "pan-mee", shopId: "s1", at: now - 5 * H, ...v });

  it("asks once, about the latest visit, after an hour and within a week", () => {
    expect(visitToAsk([visit({})], now)?.dishId).toBe("pan-mee");
    expect(visitToAsk([visit({ at: now - 0.5 * H })], now)).toBeNull();
    expect(visitToAsk([visit({ at: now - 8 * D })], now)).toBeNull();
    expect(visitToAsk([visit({ verdict: "good" }), visit({ at: now - 2 * D })], now)).toBeNull();
    expect(visitToAsk([], now)).toBeNull();
  });
  it("rests a dish for a week, or a month after a thumbs down", () => {
    const h = [visit({ at: now - 8 * D, verdict: "good" }), visit({ dishId: "satay", at: now - 8 * D, verdict: "bad" }), visit({ dishId: "sushi", at: now - 31 * D, verdict: "bad" })];
    expect(restingDishes(h, now)).toEqual(["satay"]);
  });
  it("counts going to Google Maps as choosing the dish", () => {
    const h = addVisit([], { dishId: "satay", at: now - 2 * H, onMaps: true });
    expect(restingDishes(h, now)).toEqual(["satay"]);
    expect(visitToAsk(h, now)?.dishId).toBe("satay");
    expect(badShops([{ ...h[0], verdict: "bad" }])).toEqual([]);
  });
  it("counts only the last of a few looks in a row, and never drops a real choice", () => {
    const look = (dishId: string, at: number): Visit => ({ dishId, at, onMaps: true });
    const ids = (h: Visit[]) => h.map((v) => v.dishId);
    const looked = addVisit(addVisit([], look("satay", now - 9 * 60_000)), look("ramen", now - 5 * 60_000));
    expect(ids(looked)).toEqual(["ramen"]);
    expect(ids(addVisit(looked, visit({ at: now })))).toEqual(["pan-mee"]);
    // Yesterday's look, an answered one, and a shop they set off for all stay.
    expect(ids(addVisit([look("satay", now - D)], look("ramen", now)))).toEqual(["ramen", "satay"]);
    expect(ids(addVisit([{ ...look("satay", now - 60_000), verdict: "good" }], look("ramen", now)))).toEqual(["ramen", "satay"]);
    expect(ids(addVisit([visit({ at: now - 60_000 })], look("ramen", now)))).toEqual(["ramen", "pan-mee"]);
    // Directions, then Call, for the same shop.
    expect(addVisit([visit({ at: now - 60_000 })], visit({ at: now }))).toEqual([visit({ at: now })]);
  });
  it("remembers bad shops, unless a later visit was good", () => {
    expect(badShops([visit({ verdict: "bad" }), visit({ shopId: "s2", verdict: "good" }), visit({ shopId: "s2", verdict: "bad" })])).toEqual(["s1"]);
  });
  it("moves liked dishes up, and never past a diet rule", () => {
    const base: DishQuery = { cuisine: "any", budget: ANY_BUDGET, want: [], avoid: [], diet: free, meal: "lunch" };
    const liked = tasteScore(Array.from({ length: 5 }, () => visit({ at: now - 20 * D, verdict: "good" })));
    const rate = (taste?: (id: string) => number, diet = free) =>
      Array.from({ length: 300 }, (_, i) => matchDishes({ ...base, diet, taste, random: seeded("r" + i) })).filter((l) => l.some((m) => m.dish.id === "pan-mee")).length;
    expect(rate(liked)).toBeGreaterThan(rate() * 1.5);
    expect(rate(liked, { ...free, noPork: true })).toBe(0);
    for (let i = 0; i < 50; i++) expect(dietProblem(pickOne({ ...base, taste: liked, diet: { ...free, noPork: true }, random: seeded("q" + i) })!, { ...free, noPork: true })).toBeNull();
  });
});

describe("because you liked", () => {
  const ate = (dishId: string, verdict?: Visit["verdict"], days = 10): Visit => ({ dishId, at: now - days * D, verdict });

  it("names the dish itself, or the latest liked one of the same cuisine", () => {
    const h = [ate("dim-sum", "good", 8), ate("pan-mee", "good", 9)];
    expect(becauseOf(h, "pan-mee")).toBe("pan-mee");
    expect(becauseOf(h, "wantan-mee")).toBe("dim-sum");
    expect(becauseOf(h, "satay")).toBeNull();
  });
  it("says nothing when past answers didn't help", () => {
    expect(becauseOf([], "pan-mee")).toBeNull();
    expect(becauseOf([ate("pan-mee")], "pan-mee")).toBeNull();
    expect(becauseOf([ate("pan-mee", "bad")], "wantan-mee")).toBeNull();
    // Liked once, but not the last time.
    expect(becauseOf([ate("pan-mee", "bad", 8), ate("pan-mee", "good", 20), ate("pan-mee", "good", 30)], "pan-mee")).toBeNull();
    // As many bad Chinese meals as good ones.
    expect(becauseOf([ate("pan-mee", "good"), ate("dim-sum", "bad")], "wantan-mee")).toBeNull();
  });
  it("only ever gives a reason for a dish that was moved up", () => {
    const h = [ate("pan-mee", "good"), ate("satay", "bad"), ate("sushi", "good"), ate("ramen", "bad"), ate("tom-yum", "good")];
    const score = tasteScore(h);
    for (const d of DISHES) if (becauseOf(h, d.id)) expect(score(d.id), d.id).toBeGreaterThan(0);
  });
  it("reads well in both languages, and stays quiet about a cuisine they chose", () => {
    const h = [ate("pan-mee", "good")];
    const pan = getDish("pan-mee")!;
    const wantan = getDish("wantan-mee")!;
    expect(likedText(h, wantan, STRINGS.en, "en")).toBe("Because you liked pan mee.");
    expect(likedText(h, wantan, STRINGS.zh, "zh")).toBe("因为你喜欢吃板面。");
    expect(likedText(h, wantan, STRINGS.en, "en", true)).toBe("");
    expect(likedText(h, pan, STRINGS.en, "en", true)).toBe("You liked this last time.");
    expect(likedText(h, pan, STRINGS.zh, "zh")).toBe("你上次说这个好吃。");
    expect(likedText(h, getDish("satay")!, STRINGS.en, "en")).toBe("");
  });
});

describe("two languages", () => {
  /** Calls every text function with sample values, so gaps like "undefined" show up. */
  const texts = (x: unknown): string[] => {
    if (typeof x === "string") return [x];
    if (typeof x === "function") return [String((x as (...a: unknown[]) => unknown)(3, 4))];
    return Object.values(x as object).flatMap(texts);
  };
  it("have no gaps and no leftover English", () => {
    const zh = { ...STRINGS.zh, switchTo: "" };
    const plain = Object.entries(zh).flatMap(([k, v]) => (k === "switchTo" ? [] : typeof v === "string" ? [v] : []));
    expect(plain.every((s) => /[\u4e00-\u9fff、]/.test(s))).toBe(true);
    // Text functions that call string methods need strings, so only check the rest here.
    const { ate: _a, craving: _c, results: _r, shop: _s, ...rest } = zh;
    for (const s of texts(rest).filter(Boolean)) {
      expect(s).not.toMatch(/undefined|NaN/);
      expect(s, s).toMatch(/[\u4e00-\u9fff、“]|^RM/);
    }
  });
  it("cover every dish and read naturally", () => {
    for (const d of DISHES) expect(dishLine(d, STRINGS.zh, "zh"), d.id).toMatch(/[\u4e00-\u9fff]/);
    const place = { ...kajang, label: "Kajang" };
    const pan = getDish("pan-mee")!;
    expect(dishName(pan, "zh")).toBe("板面");
    expect(placeName(place, STRINGS.zh, "zh")).toBe("加影");
    expect(travelText({ way: "walk", driveKm: 5 }, place, STRINGS.zh, "zh")).toBe("加影，走路能到");
    expect(travelText({ way: "drive", driveKm: 10 }, place, STRINGS.en, "en")).toBe("Within 10 km of Kajang");
    expect(problemText("pork", STRINGS.zh)).toBe("猪肉");
    expect(blockedText(getDish("bak-kut-teh")!, "pork", STRINGS.en, "en")).toContain("usually has pork");
    expect(blockedText(getDish("chicken-rice")!, "pork", STRINGS.en, "en")).toContain("Most places that sell chicken rice also sell pork");
    expect(problemText("meat or fish", STRINGS.zh)).toBe("肉或鱼");
  });
  it("shows walking time on foot and kilometres by car", async () => {
    const shop = { ...(await places.search(getDish("sushi")!, kajang))[0], distanceKm: 0.6, station: { name: "Kajang", metres: 300 } };
    expect(distanceText(shop, { way: "walk", driveKm: 5 }, STRINGS.en)).toBe("10 min walk");
    expect(distanceText(shop, { way: "drive", driveKm: 5 }, STRINGS.en)).toBe("600 m away");
    expect(distanceText(shop, { way: "train", driveKm: 5 }, STRINGS.en)).toBe("600 m away, 5 min walk from Kajang station");
  });
});
