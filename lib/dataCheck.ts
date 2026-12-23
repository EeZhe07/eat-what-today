/** The parts of a Google result the data check looks at. */
export interface CheckPlace {
  id: string;
  location?: { latitude: number; longitude: number };
  types?: string[];
  businessStatus?: string;
  rating?: number;
  regularOpeningHours?: unknown;
  nationalPhoneNumber?: string;
  priceRange?: unknown;
  priceLevel?: string;
  websiteUri?: string;
}

export interface CheckResult {
  dish: string;
  area: { name: string; lat: number; lng: number };
  places: CheckPlace[];
}

/** Below this share with both hours and a phone number, we look for another source. */
export const PASS = 0.8;

function km(a: { lat: number; lng: number }, b: { latitude: number; longitude: number }): number {
  const rad = Math.PI / 180;
  const x = (b.longitude - a.lng) * rad * Math.cos(((a.lat + b.latitude) / 2) * rad);
  const y = (b.latitude - a.lat) * rad;
  return Math.hypot(x, y) * 6371;
}

export function measure(results: CheckResult[]) {
  // The same shop can turn up for several dishes. Count it once.
  const shops = [...new Map(results.flatMap((r) => r.places.map((p) => [p.id, p] as const))).values()].filter(
    (p) => p.businessStatus !== "CLOSED_PERMANENTLY",
  );
  const share = (test: (p: CheckPlace) => boolean) => (shops.length ? shops.filter(test).length / shops.length : 0);
  const within = (limit: number) =>
    results.filter((r) => r.places.some((p) => p.location && km(r.area, p.location) <= limit)).length;
  const both = share((p) => !!p.regularOpeningHours && !!p.nationalPhoneNumber);
  return {
    searches: results.length,
    shops: shops.length,
    both,
    hours: share((p) => !!p.regularOpeningHours),
    phone: share((p) => !!p.nationalPhoneNumber),
    rating: share((p) => p.rating !== undefined),
    price: share((p) => !!p.priceRange || !!p.priceLevel),
    website: share((p) => !!p.websiteUri),
    halal: share((p) => !!p.types?.includes("halal_restaurant")),
    walkable: within(1),
    near: within(5),
    empty: results.filter((r) => !r.places.length).map((r) => r.dish),
    pass: shops.length > 0 && both >= PASS,
  };
}

export function summarise(results: CheckResult[]): string {
  const m = measure(results);
  const pc = (n: number) => `${Math.round(n * 100)}%`.padStart(4);
  return [
    "",
    `${m.shops} different shops from ${m.searches} searches`,
    "",
    `${pc(m.both)}  have opening hours AND a phone number (need ${PASS * 100}%)`,
    `${pc(m.hours)}  opening hours`,
    `${pc(m.phone)}  phone number`,
    `${pc(m.rating)}  rating`,
    `${pc(m.price)}  any price information`,
    `${pc(m.website)}  website`,
    `${pc(m.halal)}  tagged halal`,
    "",
    `Dishes with a shop within 1 km: ${m.walkable} of ${m.searches}`,
    `Dishes with a shop within 5 km: ${m.near} of ${m.searches}`,
    ...(m.empty.length ? [`Nothing found for: ${m.empty.join(", ")}`] : []),
    "",
    m.searches < 10 ? "The key works. This was too small to judge the data." : m.pass ? "PASS: good enough to build on." : "NOT GOOD ENOUGH: look for another source.",
    "",
  ].join("\n");
}
