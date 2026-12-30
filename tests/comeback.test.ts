import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDish } from "@/lib/dishes";
import { phoneFor } from "@/lib/homeIcon";
import { findMe, isOld } from "@/lib/locate";
import { ANY_BUDGET } from "@/lib/matchDishes";
import type { PlacesSource } from "@/lib/places";
import { rankRestaurants, type ShopFilter } from "@/lib/rankRestaurants";
import { getState, update, type Place } from "@/lib/store";
import { goodShops, type Visit } from "@/lib/taste";
import type { Period, Restaurant } from "@/lib/types";
import { justPick, places } from "./sample";

const MIN = 60_000;
const home = { lat: 2.993, lng: 101.787 };
const office = { lat: 3.158, lng: 101.712 };
const spot = (at: { lat: number; lng: number }, minutesAgo?: number): Place => ({ ...at, label: "gps", gps: true, at: minutesAgo === undefined ? undefined : Date.now() - minutesAgo * MIN });

describe("where they are now", () => {
  const phoneSays = (answer: { lat: number; lng: number } | null) => {
    const ask = vi.fn((ok: PositionCallback, no: PositionErrorCallback) =>
      queueMicrotask(() => (answer ? ok({ coords: { latitude: answer.lat, longitude: answer.lng } } as GeolocationPosition) : no({} as GeolocationPositionError))));
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: ask } });
    return ask;
  };
  beforeEach(() => update(() => ({ place: spot(home, 60) })));
  afterEach(() => vi.unstubAllGlobals());

  it("only the phone's spots go old, including ones saved before we kept the time", () => {
    expect(isOld(null)).toBe(false);
    expect(isOld(spot(home, 5))).toBe(false);
    expect(isOld(spot(home, 11))).toBe(true);
    expect(isOld(spot(home))).toBe(true);
    expect(isOld({ ...home, label: "Kajang" })).toBe(false);
  });
  it("moves with them", async () => {
    phoneSays(office);
    expect(await findMe()).toBeNull();
    expect(getState().place).toMatchObject(office);
    expect(isOld(getState().place)).toBe(false);
  });
  it("keeps the same spot when they've barely moved, so the search isn't used up twice", async () => {
    phoneSays({ lat: home.lat + 0.001, lng: home.lng });
    await findMe();
    expect(getState().place).toMatchObject(home);
    expect(isOld(getState().place)).toBe(false);
  });
  it("says so when the phone won't tell, or they're far away, and never passes the old spot off as new", async () => {
    phoneSays(null);
    expect(await findMe()).toBe("fail");
    phoneSays({ lat: 6.125, lng: 102.238 });
    expect(await findMe()).toBe("far");
    vi.stubGlobal("navigator", {});
    expect(await findMe()).toBe("fail");
    expect(isOld(getState().place)).toBe(true);
  });
  it("lets an area chosen while waiting win", async () => {
    const kajang = { ...home, label: "Kajang" };
    for (const answer of [office, null]) {
      update(() => ({ place: spot(home, 60) }));
      phoneSays(answer);
      const waiting = findMe();
      update(() => ({ place: kajang }));
      expect(await waiting).toBeNull();
      expect(getState().place).toBe(kajang);
    }
  });
  it("asks the phone once, even if two screens want to know", async () => {
    const ask = phoneSays(office);
    await Promise.all([findMe(), findMe()]);
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe("shops they liked", () => {
  const PLACE = "ChIJ0000000001";
  const visit = (shopId: string, verdict?: Visit["verdict"]): Visit => ({ dishId: shopId.split("~")[0], shopId, at: 0, verdict });
  const always = (open: number, close: number): Period[][] => Array.from({ length: 7 }, () => [{ open, close }]);
  const noon = { day: 3, minute: 720 };
  const filter: ShopFilter = { maxKm: 5, nearStation: false, openOnly: false, halalOnly: false, budget: ANY_BUDGET, now: noon };
  const shop = async (change: Partial<Restaurant>): Promise<Restaurant> => ({
    ...(await places.search(getDish("pan-mee")!, home))[0], distanceKm: 1, rating: 4.8, reviews: 900, hours: always(600, 1320), ...change,
  });

  it("counts a thumbs up for that dish at that shop, until a bad meal there", () => {
    expect([...goodShops([visit(`pan-mee~${PLACE}`, "good")])]).toEqual([`pan-mee~${PLACE}`]);
    expect(goodShops([visit(`pan-mee~${PLACE}`)]).size).toBe(0);
    expect(goodShops([visit(`pan-mee~${PLACE}`, "bad"), visit(`pan-mee~${PLACE}`, "good")]).size).toBe(0);
    expect(goodShops([visit(`satay~${PLACE}`, "bad"), visit(`pan-mee~${PLACE}`, "good")]).size).toBe(0);
    expect(goodShops([{ dishId: "pan-mee", at: 0, onMaps: true, verdict: "good" }]).size).toBe(0);
  });
  it("puts it above better rated ones, but not when it's shut, closing or too far", async () => {
    const top = await shop({ id: "top" });
    const order = async (change: Partial<Restaurant>) =>
      rankRestaurants([top, await shop({ id: "mine", rating: 3.2, reviews: 12, ...change })], { ...filter, liked: new Set(["mine"]) }).map((r) => r.id);
    expect(await order({})).toEqual(["mine", "top"]);
    expect(await order({ hours: always(1020, 1320) })).toEqual(["top", "mine"]);
    expect(await order({ hours: always(600, 740) })).toEqual(["top", "mine"]);
    expect(await order({ hours: null })).toEqual(["top", "mine"]);
    expect(await order({ distanceKm: 9 })).toEqual(["top"]);
  });
  it("is what 'Just pick for me' gives for that dish, unless they say not this shop", async () => {
    const top = await shop({ id: "top" });
    // The name doesn't mention the dish and few people reviewed it, but they've eaten it there.
    const mine = await shop({ id: "mine", rating: 3.2, reviews: 3, named: false, order: 9 });
    const source: PlacesSource = { search: async () => [top, mine], get: async () => null };
    const ask = { near: home, maxKm: 5, nearStation: false, budget: ANY_BUDGET, diet: { noPork: false, vegetarian: false, halal: false, allergies: [] }, recent: [], noDishes: [], now: noon, source, keepDish: "pan-mee" };
    expect((await justPick({ ...ask, noShops: [] }))?.shop.id).toBe("top");
    expect((await justPick({ ...ask, noShops: [], liked: new Set(["mine"]) }))?.shop.id).toBe("mine");
    expect((await justPick({ ...ask, noShops: ["mine"], liked: new Set(["mine"]) }))?.shop.id).toBe("top");
  });
});

describe("home screen icon steps", () => {
  const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
  const CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
  const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
  it("fit the phone, and stay away where they can't work", () => {
    expect(phoneFor(SAFARI, 5)).toBe("iphone");
    expect(phoneFor(CHROME, 5)).toBe("android");
    expect(phoneFor(MAC, 5)).toBe("iphone");
    expect(phoneFor(MAC, 0)).toBeNull();
    expect(phoneFor("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36", 10)).toBeNull();
    expect(phoneFor(`${SAFARI} MicroMessenger/8.0`, 5)).toBeNull();
    expect(phoneFor(`${CHROME} Instagram 300.0`, 5)).toBeNull();
    expect(phoneFor("Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148", 5)).toBeNull();
  });
});
