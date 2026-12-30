import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/shops/[placeId]/route";
import { POST } from "@/app/api/shops/route";
import { customDish, DISHES, getDish, saysDish } from "@/lib/dishes";
import { hoursText, priceText, ratingText } from "@/lib/format";
import { searchBody, toShop, weekHours, type GooglePlace } from "@/lib/google";
import { justPick } from "@/lib/justPick";
import { directionsUrl, phoneUrl, searchUrl, shopUrl } from "@/lib/mapsLinks";
import { ANY_BUDGET } from "@/lib/matchDishes";
import { googlePlaces, PlacesError } from "@/lib/places";
import { rankRestaurants, topShops } from "@/lib/rankRestaurants";
import { makeShopId, readShopId, shopKey } from "@/lib/shopId";
import { STRINGS } from "@/lib/strings";
import { badShops } from "@/lib/taste";
import { openStatus } from "@/lib/time";
import type { Restaurant } from "@/lib/types";

const kajang = { lat: 2.99312, lng: 101.78745 };
const ID = "ChIJtestplace0001";
const at = (day: number, hour: number, minute = 0) => ({ day, hour, minute });
const everyDay = (from: number, to: number) => Array.from({ length: 7 }, (_, d) => ({ open: at(d, from), close: at(to > from ? d : (d + 1) % 7, to) }));
const place = (p: Partial<GooglePlace> = {}): GooglePlace => ({
  id: ID, displayName: { text: "Sate Kajang Test" }, location: { latitude: 2.994, longitude: 101.788 }, types: ["restaurant", "food"],
  businessStatus: "OPERATIONAL", rating: 4.2, userRatingCount: 300, regularOpeningHours: { periods: everyDay(11, 22) },
  priceRange: { startPrice: { currencyCode: "MYR", units: "1" }, endPrice: { currencyCode: "MYR", units: "20" } }, nationalPhoneNumber: "03-1234 5678", ...p,
});
const full = (p: Partial<GooglePlace> = {}, more: Partial<Restaurant> = {}) => ({ ...toShop(place(p), "satay")!, distanceKm: 0.3, station: null, named: false, ...more }) as Restaurant;
const en = STRINGS.en;

describe("reading Google's opening hours", () => {
  it("handles normal days, days off and closing after midnight", () => {
    const periods = [{ open: at(1, 11), close: at(1, 15) }, { open: at(1, 17, 30), close: at(2, 2) }, { open: at(6, 18), close: at(0, 1) }];
    const w = weekHours(place({ regularOpeningHours: { periods } }))!;
    expect(w[1]).toEqual([{ open: 660, close: 900 }, { open: 1050, close: 1560 }]);
    expect(w[6]).toEqual([{ open: 1080, close: 1500 }]);
    expect(w[2]).toEqual([]);
    expect(openStatus(w, { day: 2, minute: 90 })).toMatchObject({ open: true, closes: 120 });
    expect(openStatus(w, { day: 0, minute: 30 }).open).toBe(true);
  });
  it("handles always open, and open for two days straight", () => {
    const always = weekHours(place({ regularOpeningHours: { periods: [{ open: at(0, 0) }] } }))!;
    expect(always).toHaveLength(7);
    for (const d of always) expect(d).toEqual([{ open: 0, close: 1440 }]);
    const long = weekHours(place({ regularOpeningHours: { periods: [{ open: at(5, 10), close: at(0, 22) }] } }))!;
    expect([long[5], long[6], long[0]]).toEqual([[{ open: 600, close: 1440 }], [{ open: 0, close: 2760 }], []]);
    for (const [day, minute, open] of [[5, 599, false], [5, 1439, true], [6, 0, true], [6, 1439, true], [0, 1319, true], [0, 1320, false]] as const)
      expect(openStatus(long, { day, minute }).open, `${day} ${minute}`).toBe(open);
  });
  it("uses holiday hours for a holiday", () => {
    // 25 December 2026 is a Friday.
    const xmas = { year: 2026, month: 12, day: 25 };
    const base = { regularOpeningHours: { periods: everyDay(11, 22) } };
    const closed = weekHours(place({ ...base, currentOpeningHours: { specialDays: [{ date: xmas }], periods: [] } }))!;
    expect(closed[5]).toEqual([]);
    expect(closed[4]).toEqual([{ open: 660, close: 1320 }]);
    const short = weekHours(place({ ...base, currentOpeningHours: { specialDays: [{ date: xmas }], periods: [{ open: { ...at(5, 12), date: xmas }, close: { ...at(5, 16), date: xmas } }] } }))!;
    expect(short[5]).toEqual([{ open: 720, close: 960 }]);
    const nonstop = weekHours(place({ ...base, currentOpeningHours: { specialDays: [{ date: xmas }], periods: [{ open: { ...at(3, 0), date: { ...xmas, day: 23 } }, close: { ...at(2, 23, 59), date: { ...xmas, day: 29 } } }] } }))!;
    expect(nonstop[5]).toEqual([{ open: 0, close: 1440 }]);
  });
  it("says so when hours aren't listed, and never calls that shop open", () => {
    const shop = full({ regularOpeningHours: undefined });
    expect(shop.hours).toBeNull();
    expect(hoursText(shop, { day: 3, minute: 720 }, en)).toBe("Hours not listed");
    expect(rankRestaurants([shop], { maxKm: 5, nearStation: false, openOnly: true, halalOnly: false, budget: ANY_BUDGET, now: { day: 3, minute: 720 } })).toEqual([]);
  });
});

describe("reading the rest of a Google shop", () => {
  it("skips closed-down shops and copes with missing details", () => {
    expect(toShop(place({ businessStatus: "CLOSED_PERMANENTLY" }), "satay")).toBeNull();
    expect(toShop(place({ businessStatus: "CLOSED_TEMPORARILY" }), "satay")).toBeNull();
    const bare = full({ rating: undefined, userRatingCount: undefined, priceRange: undefined, nationalPhoneNumber: undefined });
    expect([ratingText(bare, en), priceText(bare, en), bare.phone]).toEqual(["No reviews yet", "Price not listed", null]);
  });
  it("words prices the way Google gives them", () => {
    const text = (from?: string, to?: string, currencyCode = "MYR") => priceText(full({ priceRange: { startPrice: { currencyCode, units: from }, endPrice: to ? { currencyCode, units: to } : undefined } }), en);
    expect([text("1", "20"), text(undefined, "20"), text("20", "40"), text("100"), text("5", "10", "USD")]).toEqual(["Under RM20", "Under RM20", "RM20 to 40", "RM100 and up", "Price not listed"]);
  });
  it("knows when a shop's name or type fits the dish", () => {
    const says = (dish: string, name: string, kinds: string[] = []) => saysDish(getDish(dish)!, name, kinds);
    expect(says("chicken-rice", "The Chicken Rice Shop @ Lotus")).toBe(true);
    expect(says("chicken-rice", "日粮海南鸡饭 Our Daily")).toBe(true);
    expect(says("ramen", "Ichika", ["ramen_restaurant"])).toBe(true);
    expect(says("ramen", "The Brew House", ["restaurant"])).toBe(false);
    expect(says("satay", "Satellite Cafe")).toBe(false);
    expect(says("dai-chow", "Test 大炒 Restoran")).toBe(true);
    expect(says("dai-chow", "Test 海南鸡饭店", ["chinese_restaurant"])).toBe(false);
    expect(says("satay", "Red Card Cafe @ Medan Sate Kajang")).toBe(false);
    expect(says("mixed-rice", "Test 经济饭 Restoran")).toBe(true);
    expect(says("kuey-teow-soup", "Test Kuey Teow Th'ng")).toBe(true);
    expect(says("char-siu-rice", "Test 日式烧肉", ["japanese_restaurant"])).toBe(false);
    expect(says("nasi-goreng", "Test 炒饭", ["chinese_restaurant"])).toBe(false);
    expect(says("fish-head-noodles", "Test Curry Fish Head")).toBe(false);
    expect(says("ayam-gepuk", "Ayam Gepuk Test")).toBe(true);
    expect(says("ayam-penyet", "Ayam Gepuk Test")).toBe(false);
    expect(says("kimbap", "Test", ["korean_restaurant"])).toBe(false);
    expect(says("pho", "Test", ["vietnamese_restaurant"])).toBe(true);
    expect(says("salad-bowl", "Test Poke Bowl")).toBe(false);
    expect(says("prawn-mee", "Test Curry&Prawn Noodle Stall")).toBe(true);
    expect(says("fish-and-chips", "Test Fish&Chips")).toBe(true);
    expect(says("nasi-briyani", "Test Nasi Beriyani")).toBe(true);
    expect(says("duck-rice", "Test Roasted Duck")).toBe(true);
    expect(says("yong-tau-foo", "Test Hakka Yong Taufu")).toBe(true);
    // A town's name says where a shop is, not what it sells.
    expect(says("chicken-hor-fun", "Test Ipoh Burger Cafe")).toBe(false);
    expect(says("chicken-hor-fun", "Test Ipoh Hor Fun")).toBe(true);
    expect(says("chicken-hor-fun", "Test Chicken Ho Fun")).toBe(true);
    expect(says("nasi-mandi", "Test Hadramout Restaurant")).toBe(true);
    expect(says("banh-mi", "Test Super Saigon")).toBe(true);
    expect(says("mee-bandung", "Test Muar Seafood")).toBe(false);
    expect(says("mee-bandung", "Test Mee Bandung Muar")).toBe(true);
    expect(saysDish(customDish("Cendol"), "Cendol Bakar", [])).toBe(true);
    for (const d of DISHES) expect(d.signs.length, d.id).toBeGreaterThan(0);
  });
  it("puts the chicken rice shop above a better rated shop that may not sell it", () => {
    const sure = full({ id: "ChIJsure000001", rating: 4.1, userRatingCount: 332 }, { named: true, order: 0 });
    const popular = full({ id: "ChIJpopular001", rating: 4.6, userRatingCount: 826 }, { order: 12 });
    const f = { maxKm: 5, nearStation: false, openOnly: false, halalOnly: false, budget: ANY_BUDGET, now: { day: 3, minute: 720 } };
    expect(rankRestaurants([popular, sure], f)[0].id).toBe(sure.id);
  });
});

describe("one shop, several dishes", () => {
  const a = makeShopId("satay", ID);
  const b = makeShopId("nasi-lemak", ID);
  it("is still one shop", () => {
    expect(readShopId(a)).toEqual({ dishId: "satay", placeId: ID });
    expect(shopKey(a)).toBe(shopKey(b));
    expect(readShopId("satay~2.993~101.787~3")).toBeNull();
    expect(readShopId("nonsense")).toBeNull();
    expect(badShops([{ dishId: "satay", shopId: a, at: 1, verdict: "bad" }])).toEqual([ID]);
  });
  it("is listed once, and never makes a ticked dish vanish", () => {
    const f = { maxKm: 5, nearStation: false, openOnly: false, halalOnly: false, budget: ANY_BUDGET, now: { day: 3, minute: 720 } };
    const others = Array.from({ length: 6 }, (_, i) => full({ id: `ChIJother0000${i}`, rating: 4.8 }, { named: true }));
    const top = topShops(rankRestaurants([...others, full({ rating: 3.5 }, { id: b, dishId: "nasi-lemak" }), full({ rating: 3.5 }, { id: makeShopId("nasi-kerabu", ID), dishId: "nasi-kerabu", order: 9 })], f));
    expect(top).toHaveLength(5);
    expect(top.filter((s) => shopKey(s.id) === ID)).toHaveLength(1);
    const same = topShops(rankRestaurants([...others, full({ rating: 3.5 }, { id: b, dishId: "satay" }), full({ rating: 3.5 }, { id: makeShopId("nasi-kerabu", ID), dishId: "nasi-kerabu", order: 9 })], f));
    expect(same.map((s) => shopKey(s.id))).toContain(ID);
  });
  it("isn't offered again for another dish after 'not this shop'", async () => {
    const source = { search: async () => [full({}, { id: b, dishId: "nasi-lemak" })], get: async () => null };
    const q = { near: kajang, maxKm: 5, nearStation: false, budget: ANY_BUDGET, diet: { noPork: false, vegetarian: false, halal: false, allergies: [] }, recent: [], noDishes: [], now: { day: 3, minute: 750 }, source };
    expect(await justPick({ ...q, noShops: [] })).toMatchObject({ shop: { id: b } });
    expect(await justPick({ ...q, noShops: [a] })).toBeNull();
  });
});

describe("no pork", () => {
  const server = vi.fn<() => Promise<Response>>();
  beforeEach(() => { vi.stubGlobal("fetch", server); server.mockReset(); });
  afterEach(() => vi.unstubAllGlobals());
  const f = { maxKm: 5, nearStation: false, openOnly: false, halalOnly: false, budget: ANY_BUDGET, now: { day: 3, minute: 720 } };
  const found = async (dish: string, types: string[]) => {
    server.mockResolvedValue(Response.json({ shops: [toShop(place({ types }), dish)] }));
    // A new place each time, so no answer is reused.
    const shops = await googlePlaces.search(getDish(dish)!, { lat: 2.994 + server.mock.calls.length / 1000 + types.length / 100, lng: 101.788 }, { maxKm: 5, openOnly: false });
    return [rankRestaurants(shops, { ...f, noPork: true }).length, rankRestaurants(shops, f).length];
  };

  it("hides Chinese restaurants for dishes that aren't Chinese, unless they're tagged halal", async () => {
    expect(await found("nasi-campur", ["chinese_restaurant", "restaurant"])).toEqual([0, 1]);
    expect(await found("mee-rebus", ["chinese_noodle_restaurant", "restaurant"])).toEqual([0, 1]);
    expect(await found("nasi-goreng", ["chinese_restaurant", "halal_restaurant", "restaurant"])).toEqual([1, 1]);
    expect(await found("ayam-penyet", ["malaysian_restaurant", "restaurant"])).toEqual([1, 1]);
  });
  it("keeps them for vegetarian mixed rice", async () => {
    expect(await found("veg-mixed-rice", ["chinese_restaurant", "vegetarian_restaurant"])).toEqual([1, 1]);
  });
});

describe("just pick with real shops", () => {
  const q = { near: kajang, maxKm: 5, nearStation: false, budget: ANY_BUDGET, diet: { noPork: false, vegetarian: false, halal: false, allergies: [] }, recent: [], noDishes: [], noShops: [], now: { day: 3, minute: 750 } };
  const shopFor = (dishId: string, more: Partial<Restaurant>) => full({}, { id: makeShopId(dishId, ID), dishId, ...more });

  it("passes over a doubtful shop while there are tries left", async () => {
    let n = 0;
    const source = { search: async (d: { id: string }) => [shopFor(d.id, ++n < 3 ? { order: 9 } : { order: 9, named: true })], get: async () => null };
    expect(await justPick({ ...q, source })).toMatchObject({ shop: { named: true } });
    expect(n).toBe(3);
  });
  it("prefers a shop people have been to", async () => {
    const source = { search: async (d: { id: string }) => [shopFor(d.id, { named: true, rating: 0, reviews: 0 }), { ...shopFor(d.id, { order: 2 }), id: makeShopId(d.id, "ChIJvisited001") }], get: async () => null };
    expect(await justPick({ ...q, source })).toMatchObject({ shop: { reviews: 300 } });
  });
  it("falls back to the first doubtful one, and keeps the dish they asked to keep", async () => {
    const asked: string[] = [];
    const source = { search: async (d: { id: string }) => { asked.push(d.id); return [shopFor(d.id, { order: 9 })]; }, get: async () => null };
    expect(await justPick({ ...q, source })).toMatchObject({ dish: { id: asked[0] } });
    expect(asked).toHaveLength(4);
    expect(await justPick({ ...q, source, keepDish: "ramen" })).toMatchObject({ dish: { id: "ramen" }, switched: false });
    expect(asked).toHaveLength(5);
  });
});

describe("links", () => {
  it("open directions to that exact shop, and dial its number", () => {
    const url = new URL(directionsUrl(full({ displayName: { text: "A&B 鸡饭" } }), { way: "train", driveKm: 5 }));
    expect(Object.fromEntries(url.searchParams)).toEqual({ api: "1", destination: "A&B 鸡饭", destination_place_id: ID, travelmode: "transit" });
    expect(phoneUrl("03-1234 5678")).toBe("tel:0312345678");
  });
  it("open one shop by its id when we can't show it ourselves", () => {
    const url = new URL(shopUrl(getDish("satay")!, makeShopId("satay", ID)));
    expect(Object.fromEntries(url.searchParams)).toEqual({ api: "1", query: "Satay", query_place_id: ID });
  });
  it("look for dai chow in Chinese, because the English name finds shops far away", () => {
    const daiChow = getDish("dai-chow")!;
    expect(searchBody(daiChow, kajang, 5, true).textQuery).toBe("煮炒");
    expect(searchBody(getDish("satay")!, kajang, 5, true).textQuery).toBe("Satay");
    expect(new URL(searchUrl(daiChow, { ...kajang, label: "Kajang" })).searchParams.get("query")).toBe("煮炒 near Kajang");
  });
});

describe("asking Google", () => {
  const google = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  const json = (data: unknown, status = 200) => Response.json(data, { status });
  const post = (body: unknown) => POST(new Request("http://localhost/api/shops", { method: "POST", body: JSON.stringify(body) }));
  const ask = { dish: "satay", lat: 2.993, lng: 101.787, maxKm: 1, openOnly: true };

  beforeEach(() => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "test-key-123");
    vi.stubGlobal("fetch", google);
    vi.spyOn(console, "error").mockImplementation(() => {});
    google.mockReset();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("sends one search and returns shops without the key", async () => {
    google.mockResolvedValue(json({ places: [place(), place({ id: "ChIJgone00001", businessStatus: "CLOSED_PERMANENTLY" })] }));
    const text = await (await post(ask)).text();
    expect(google).toHaveBeenCalledTimes(1);
    expect(JSON.parse(google.mock.calls[0][1].body as string)).toMatchObject({ textQuery: "Satay", openNow: true, regionCode: "MY", locationBias: { circle: { radius: 1000 } } });
    expect(JSON.parse(text).shops).toHaveLength(1);
    expect(text).not.toContain("test-key");
  });
  it("refuses nonsense without spending a search", async () => {
    for (const bad of [null, {}, { ...ask, dish: "nope" }, { ...ask, dish: "custom:" }, { ...ask, lat: "3" }, { ...ask, lat: 51.5, lng: 0 }]) expect((await post(bad)).status).toBe(400);
    expect(await (await GET(new Request("http://localhost"), { params: Promise.resolve({ placeId: "../x" }) })).json()).toEqual({ shop: null });
    expect(google).not.toHaveBeenCalled();
  });
  it("tells apart used up, bad key, down and no key", async () => {
    const problem = async () => (await (await post(ask)).json()).problem;
    google.mockResolvedValueOnce(json({ error: {} }, 429));
    expect(await problem()).toBe("limit");
    google.mockResolvedValueOnce(json({ error: { details: [{ reason: "API_KEY_INVALID" }] } }, 400));
    expect(await problem()).toBe("setup");
    google.mockRejectedValueOnce(new Error("offline")).mockRejectedValueOnce(new Error("offline"));
    expect(await problem()).toBe("down");
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "");
    expect(await problem()).toBe("setup");
  });
  it("asks once more when Google goes quiet, but not when it says no", async () => {
    google.mockRejectedValueOnce(new Error("quiet")).mockResolvedValueOnce(json({ places: [place()] }));
    expect((await (await post(ask)).json()).shops).toHaveLength(1);
    expect(google).toHaveBeenCalledTimes(2);
    google.mockResolvedValueOnce(json({ error: {} }, 429));
    await post(ask);
    expect(google).toHaveBeenCalledTimes(3);
  });
  it("never writes the key to the log", async () => {
    google.mockResolvedValueOnce(json({ error: { message: "bad key test-key-123" } }, 403));
    await post(ask);
    expect(vi.mocked(console.error).mock.calls.join()).not.toContain("test-key-123");
  });
});

describe("the phone's side", () => {
  const server = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
  beforeEach(() => { vi.stubGlobal("fetch", server); server.mockReset(); });
  afterEach(() => vi.unstubAllGlobals());
  const near = (n: number) => ({ lat: kajang.lat + n / 100, lng: kajang.lng });
  const options = { maxKm: 1, openOnly: true };

  it("searches once, then reuses the answer for going back and for shop details", async () => {
    server.mockImplementation(async () => Response.json({ shops: [toShop(place(), "satay")] }));
    const [shop] = await googlePlaces.search(getDish("satay")!, near(1), options);
    await googlePlaces.search(getDish("satay")!, near(1), options);
    expect(shop).toMatchObject({ named: true, station: { name: "Stadium Kajang" } });
    expect(await googlePlaces.get(shop.id, near(1))).toMatchObject({ id: shop.id, name: shop.name });
    // The same shop for another dish: still no extra request, but it's judged on that dish.
    expect(await googlePlaces.get(makeShopId("ramen", ID), near(1))).toMatchObject({ dishId: "ramen", named: false });
    expect(server).toHaveBeenCalledTimes(1);
  });
  it("sends a rough location only", async () => {
    server.mockImplementation(async () => Response.json({ shops: [] }));
    await googlePlaces.search(getDish("satay")!, near(2), options);
    expect(JSON.parse(server.mock.calls[0][1]!.body as string)).toEqual({ dish: "satay", lat: 3.013, lng: 101.787, ...options });
    expect(server.mock.calls[0][0]).toBe("/api/shops");
  });
  it("doesn't remember a failure, so trying again works", async () => {
    server.mockImplementationOnce(async () => Response.json({ problem: "limit" }, { status: 503 }));
    await expect(googlePlaces.search(getDish("satay")!, near(3), options)).rejects.toEqual(new PlacesError("limit"));
    server.mockImplementationOnce(async () => Response.json({ shops: [] }));
    expect(await googlePlaces.search(getDish("satay")!, near(3), options)).toEqual([]);
  });
  it("still settles the dish when shops can't be listed", async () => {
    server.mockRejectedValue(new Error("offline"));
    const got = await justPick({ near: near(4), maxKm: 1, nearStation: false, budget: ANY_BUDGET, diet: { noPork: true, vegetarian: false, halal: false, allergies: [] }, recent: [], noDishes: [], noShops: [], now: { day: 3, minute: 750 } });
    expect(got).toMatchObject({ problem: "down" });
    expect(server).toHaveBeenCalledTimes(1);
  });
});
