import { getDish } from "./dishes";
import { distanceKm, nearestStation, offset, STATIONS, STATION_WALK_M } from "./geo";
import { seeded } from "./random";
import type { Dish, LatLng, Period, Restaurant } from "./types";

/**
 * Where restaurants come from. The prototype uses made-up shops; Stage 3 adds a
 * Google version with the same two functions, so no screen has to change.
 */
export interface PlacesSource {
  search(dish: Dish, near: LatLng): Promise<Restaurant[]>;
  get(id: string, near: LatLng | null): Promise<Restaurant | null>;
}

const SHOPS_PER_DISH = 16;
const FIRST = ["Lucky Stool", "Blue Awning", "Three Uncles", "Corner Lamp", "Old Clock", "Green Tile", "Two Spoons", "Rainy Day", "Red Kettle", "Long Table", "Night Fan", "Paper Umbrella", "Big Wok", "Quiet Lane", "Marble Top", "Seven Plates"];
const LAST = ["Kitchen", "Eatery", "House", "Corner", "Dining", "Makan Place"];

const H = 60;
const HOURS: Period[] = [
  { open: 7 * H, close: 15 * H },
  { open: 10 * H, close: 22 * H },
  { open: 11 * H, close: 21.5 * H },
  { open: 11.5 * H, close: 23 * H },
  { open: 17 * H, close: 26 * H },
  { open: 18 * H, close: 28 * H },
  { open: 0, close: 24 * H },
];

function build(dish: Dish, origin: LatLng, i: number): Restaurant {
  const key = `${dish.id}~${origin.lat.toFixed(3)}~${origin.lng.toFixed(3)}~${i}`;
  const r = seeded(key);

  // Like real life, about a third of dishes have no shop close to a given area.
  const luck = seeded(key.slice(0, key.lastIndexOf("~")))();
  const closest = luck < 0.65 ? 0.3 : 1.5 + (luck - 0.65) * 4;

  // Every third shop sits near a station, the rest are scattered further and further out.
  const reach = closest + (i / SHOPS_PER_DISH) ** 1.6 * 24;
  const stations = STATIONS.filter((s) => {
    const km = distanceKm(origin, s);
    return km <= Math.max(3, reach) && (closest < 1 || km > closest + 0.6);
  });
  const location =
    i % 3 === 0 && stations.length
      ? offset(stations[Math.floor(r() * stations.length)], 0.1 + r() * 0.5, r() * 6.28)
      : offset(origin, reach * (0.7 + r() * 0.5), r() * 6.28);
  const near = nearestStation(location);

  const usual = HOURS[Math.floor(r() * HOURS.length)];
  const dayOff = r() < 0.3 ? Math.floor(r() * 7) : -1;
  const [lo, hi] = dish.price;
  const shift = 0.85 + r() * 0.35;

  return {
    id: key,
    dishId: dish.id,
    name: `${FIRST[(i * 5 + dish.id.length + dish.id.charCodeAt(0)) % FIRST.length]} ${LAST[Math.floor(r() * LAST.length)]}`,
    location,
    distanceKm: distanceKm(origin, location),
    station: near.metres <= STATION_WALK_M ? near : null,
    rating: Math.round((3.4 + r() * 1.4) * 10) / 10,
    reviews: Math.round(10 ** (1 + r() * 2.5)),
    price: r() < 0.25 ? null : [Math.round(lo * shift), Math.round(hi * shift)],
    phone: r() < 0.1 ? null : `03-0000 ${String(1000 + Math.floor(r() * 9000))}`,
    hours: Array.from({ length: 7 }, (_, d) => (d === dayOff ? [] : [usual])),
    halalTagged: !dish.contains.includes("pork") && !dish.contains.includes("alcohol") && r() < 0.5,
    sample: true,
  };
}

export const samplePlaces: PlacesSource = {
  async search(dish, near) {
    return Array.from({ length: SHOPS_PER_DISH }, (_, i) => build(dish, near, i));
  },
  async get(id, near) {
    const [dishId, lat, lng, i] = id.split("~");
    const dish = getDish(dishId);
    const index = Number(i);
    const origin = { lat: Number(lat), lng: Number(lng) };
    if (!dish || !Number.isInteger(index) || index < 0 || index >= SHOPS_PER_DISH) return null;
    if (!Number.isFinite(origin.lat) || !Number.isFinite(origin.lng)) return null;
    const shop = build(dish, origin, index);
    return near ? { ...shop, distanceKm: distanceKm(near, shop.location) } : shop;
  },
};

export const places: PlacesSource = samplePlaces;
