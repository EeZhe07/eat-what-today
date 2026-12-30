import { describe, expect, it } from "vitest";
import { DISHES, customDish, getDish } from "@/lib/dishes";
import { covered, distanceKm, nearestStation, STATIONS, STATION_WALK_M } from "@/lib/geo";
import { ANY_BUDGET } from "@/lib/matchDishes";
import { canGo, trainNear } from "@/lib/travel";
import { fairRating, passes, rankRestaurants, type ShopFilter } from "@/lib/rankRestaurants";
import { clock } from "@/lib/format";
import { STRINGS } from "@/lib/strings";
import { klNow, mealFor, openStatus } from "@/lib/time";
import type { Period } from "@/lib/types";
import areas from "@/data/areas.json";
import { places } from "./sample";

const bangsar = { lat: 3.13, lng: 101.671 };
const noon = { day: 3, minute: 12 * 60 };
const wide: ShopFilter = { maxKm: 50, nearStation: false, openOnly: false, halalOnly: false, budget: ANY_BUDGET, now: noon };
const everyDay = (p: Period): Period[][] => Array.from({ length: 7 }, () => [p]);

describe("opening hours", () => {
  const late = everyDay({ open: 17 * 60, close: 26 * 60 });
  it("stays open past midnight, then closes", () => {
    expect(openStatus(late, { day: 2, minute: 60 })).toMatchObject({ open: true, closes: 120, minutesLeft: 60 });
    expect(openStatus(late, { day: 2, minute: 121 })).toEqual({ open: false, opensDay: 2, opens: 1020 });
  });
  it("uses the day before for after-midnight hours", () => {
    const h = late.map((x, d) => (d === 1 ? [] : x));
    expect(openStatus(h, { day: 2, minute: 60 }).open).toBe(false);
    expect(openStatus(h, { day: 1, minute: 60 }).open).toBe(true);
    expect(openStatus(h, { day: 1, minute: 1100 })).toEqual({ open: false, opensDay: 2, opens: 1020 });
  });
  it("handles all day, never open, and clock text", () => {
    expect(openStatus(everyDay({ open: 0, close: 1440 }), noon)).toMatchObject({ open: true, allDay: true });
    expect(openStatus(everyDay({ open: 0, close: 0 }).map(() => []), noon)).toEqual({ open: false, opensDay: null, opens: null });
    const text = (lang: "en" | "zh") => [0, 720, 21.5 * 60, 1560].map((m) => clock(m, STRINGS[lang]));
    expect(text("en")).toEqual(["12am", "12pm", "9:30pm", "2am"]);
    expect(text("zh")).toEqual(["0:00", "12:00", "21:30", "2:00"]);
  });
  it("reads Malaysian time", () => {
    expect(klNow(Date.UTC(2026, 11, 23, 17, 30))).toEqual({ day: 4, minute: 90 });
    expect([mealFor(480), mealFor(720), mealFor(1140), mealFor(60)]).toEqual(["breakfast", "lunch", "dinner", "supper"]);
  });
});

describe("distance and stations", () => {
  it("measures roughly right", () => {
    expect(distanceKm({ lat: 3.1342, lng: 101.6864 }, { lat: 3.159, lng: 101.7133 })).toBeCloseTo(4.06, 1);
    expect(nearestStation({ lat: 3.128, lng: 101.6795 }).name).toBe("Bangsar");
  });
});

/** Rough boxes round each state, to catch a mistyped number. South, north, west, east. */
const STATE_BOX: Record<string, [number, number, number, number]> = {
  "Kuala Lumpur": [3.03, 3.25, 101.6, 101.77],
  Putrajaya: [2.88, 2.99, 101.66, 101.73],
  Selangor: [2.58, 3.87, 100.75, 101.98],
  Melaka: [2.05, 2.55, 101.95, 102.6],
  Johor: [1.25, 2.9, 102.45, 104.45],
  "Negeri Sembilan": [2.4, 3.3, 101.75, 102.75],
  Perak: [3.65, 5.95, 100.35, 101.75],
  Penang: [5.1, 5.6, 100.15, 100.6],
};

describe("areas", () => {
  it("are listed once, inside their state, and near the station they share a name with", () => {
    expect(new Set(areas.map((a) => a.name)).size).toBe(areas.length);
    expect(new Set(areas.map((a) => `${a.lat} ${a.lng}`)).size).toBe(areas.length);
    let shared = 0;
    for (const a of areas) {
      const [south, north, west, east] = STATE_BOX[a.state] ?? [0, 0, 0, 0];
      expect(a.lat, `${a.name}, ${a.state}`).toBeGreaterThanOrEqual(south);
      expect(a.lat, `${a.name}, ${a.state}`).toBeLessThanOrEqual(north);
      expect(a.lng, `${a.name}, ${a.state}`).toBeGreaterThanOrEqual(west);
      expect(a.lng, `${a.name}, ${a.state}`).toBeLessThanOrEqual(east);
      const station = STATIONS.find((s) => a.name.split(/ \(|\)/).includes(s.name));
      if (!station) continue;
      shared++;
      expect(distanceKm(a, station), `${a.name} and ${station.name} station`).toBeLessThan(3);
    }
    expect(shared).toBeGreaterThan(10);
  });
  it("reach the far towns of each state we cover, and stop at the ones we don't", () => {
    const inside = {
      "Hulu Bernam": { lat: 3.7, lng: 101.52 },
      "Ulu Yam": { lat: 3.44, lng: 101.67 },
      "Sungai Lui": { lat: 3.17, lng: 101.87 },
      "Bagan Lalang": { lat: 2.6, lng: 101.69 },
      "Sungai Air Tawar": { lat: 3.84, lng: 100.83 },
      Jeram: { lat: 3.21, lng: 101.31 },
      "Pulau Sebang": { lat: 2.46, lng: 102.23 },
      Kukup: { lat: 1.325, lng: 103.443 },
      Jemaluang: { lat: 2.27, lng: 103.86 },
      Bekok: { lat: 2.32, lng: 103.15 },
      "Sungai Rengit": { lat: 1.34, lng: 104.22 },
      Lukut: { lat: 2.575, lng: 101.82 },
      "Kuala Sepetang": { lat: 4.835, lng: 100.63 },
      "Hutan Melintang": { lat: 3.88, lng: 100.93 },
      "Kuala Kurau": { lat: 5.01, lng: 100.43 },
      "Teluk Kumbar": { lat: 5.285, lng: 100.225 },
      "Sungai Bakap": { lat: 5.22, lng: 100.5 },
    };
    for (const [name, p] of Object.entries(inside)) expect(covered(p), name).toBe(true);
    const outside = { "Alor Setar": { lat: 6.12, lng: 100.37 }, "Kota Bharu": { lat: 6.125, lng: 102.238 }, Kuantan: { lat: 3.808, lng: 103.326 } };
    for (const [name, p] of Object.entries(outside)) expect(covered(p), name).toBe(false);
  });
  it("ask someone who goes by train again when they're somewhere without one", () => {
    const at = (name: string) => areas.find((a) => a.name === name)!;
    expect(canGo({ way: "train", driveKm: 5 }, at("Kajang"))).toBe(true);
    expect(canGo({ way: "train", driveKm: 5 }, at("Ipoh"))).toBe(false);
    expect(canGo({ way: "walk", driveKm: 5 }, at("Ipoh"))).toBe(true);
    expect(canGo({ way: "drive", driveKm: 5 }, at("Ipoh"))).toBe(true);
  });
  it("only offer MRT or LRT where there's a station nearby", () => {
    const train = (name: string) => trainNear(areas.find((a) => a.name === name)!);
    expect(["Bangsar", "Kajang", "Klang", "Putrajaya"].map(train)).toEqual([true, true, true, true]);
    expect(["Sabak Bernam", "Melaka City (Jonker Street)", "Muar", "Johor Bahru (city centre)", "Seremban", "Ipoh", "George Town"].map(train)).toEqual([false, false, false, false, false, false, false]);
  });
});

describe("sample shops", () => {
  it("are the same every time and can be reopened from the id alone", async () => {
    const a = await places.search(getDish("pan-mee")!, bangsar);
    expect(await places.search(getDish("pan-mee")!, bangsar)).toEqual(a);
    const again = await places.get(a[4].id, bangsar);
    expect(again).toMatchObject({ id: a[4].id, name: a[4].name, phone: a[4].phone });
    expect(await places.get("nonsense", null)).toBeNull();
    expect(new Set(a.map((s) => s.name.split(" ").slice(0, 2).join(" "))).size).toBe(a.length);
  });
  it("work for a typed dish", async () => {
    const [shop] = await places.search(customDish("Cendol"), bangsar);
    expect((await places.get(shop.id, null))?.name).toBe(shop.name);
  });
  it("never tag a pork or alcohol dish as halal", async () => {
    for (const d of DISHES.filter((x) => x.contains.includes("pork") || x.contains.includes("alcohol")))
      expect((await places.search(d, bangsar)).some((s) => s.halalTagged)).toBe(false);
  });
  it("give every area something within 5 km for most dishes", async () => {
    for (const area of areas) {
      let some = 0;
      for (const d of DISHES) some += (await places.search(d, area)).some((s) => s.distanceKm <= 5) ? 1 : 0;
      expect(some, area.name).toBeGreaterThan(DISHES.length * 0.9);
    }
    // Every area times every dish: slow, more so while a build is running.
  }, 30_000);
});

describe("ranking", () => {
  it("obeys every filter", async () => {
    const f: ShopFilter = { ...wide, maxKm: 10, nearStation: true, openOnly: true, halalOnly: true };
    const all = (await Promise.all(DISHES.map((d) => places.search(d, bangsar)))).flat();
    const out = rankRestaurants(all, f);
    expect(out.length).toBeGreaterThan(0);
    for (const r of out) {
      expect(r.distanceKm).toBeLessThanOrEqual(10);
      expect(r.station!.metres).toBeLessThanOrEqual(STATION_WALK_M);
      expect(openStatus(r.hours, noon).open).toBe(true);
      expect(r.halalTagged).toBe(true);
    }
    expect(all.filter((r) => passes(r, f)).length).toBe(out.length);
  });
  it("trusts many reviews over a few, and drops duplicates", async () => {
    expect(fairRating(4.6, 900)).toBeGreaterThan(fairRating(4.9, 8));
    const [a] = await places.search(getDish("sushi")!, bangsar);
    const good = { ...a, id: "good", rating: 4.6, reviews: 900 };
    const few = { ...a, id: "few", rating: 4.9, reviews: 8 };
    expect(rankRestaurants([few, good, good], wide).map((r) => r.id)).toEqual(["good", "few"]);
  });
});
