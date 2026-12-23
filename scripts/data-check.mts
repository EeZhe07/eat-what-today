/**
 * Is Google's shop information good enough for this app?
 *
 *   npm run data-check -- --one     1 search, just to see that the key works
 *   npm run data-check              30 searches around Kajang
 *   npm run data-check -- --areas "Kajang,Cheras"   30 searches split between areas
 *
 * Prints totals only. Google's terms don't let us keep shop names, ratings or
 * hours, so nothing from Google is saved.
 */
import { readFileSync } from "node:fs";
import { summarise, type CheckPlace } from "../lib/dataCheck.ts";

const SEARCHES = 30;
const FIELDS = [
  "id", "location", "types", "businessStatus", "rating", "userRatingCount",
  "regularOpeningHours", "nationalPhoneNumber", "priceRange", "priceLevel", "websiteUri",
].map((f) => `places.${f}`).join(",");

interface Dish { id: string; en: string; search?: string }
interface Area { name: string; lat: number; lng: number }

const read = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8")) as T;
const args = process.argv.slice(2);
const option = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };

function stop(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const key = process.env.GOOGLE_MAPS_API_KEY?.trim();
if (!key) stop("No key found. Open .env.local, paste your key after GOOGLE_MAPS_API_KEY= and save.");

const areas = read<Area[]>("areas.json");
const chosen = (option("--areas") ?? "Kajang").split(",").map((n) => {
  const name = n.trim().toLowerCase();
  return areas.find((a) => a.name.toLowerCase() === name) ?? areas.find((a) => a.name.toLowerCase().includes(name)) ?? stop(`Don't know the area "${n.trim()}". See data/areas.json.`);
});

// Spread the picks over the whole list, so every cuisine is covered.
const dishes = read<Dish[]>("dishes.json");
const total = args.includes("--one") ? 1 : SEARCHES;
const jobs = Array.from({ length: total }, (_, i) => ({
  dish: dishes[Math.floor((i * dishes.length) / total)],
  area: chosen[i % chosen.length],
}));

async function search(dish: Dish, area: Area): Promise<CheckPlace[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key!, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify({
      textQuery: dish.search ?? dish.en,
      regionCode: "MY",
      pageSize: 20,
      locationBias: { circle: { center: { latitude: area.lat, longitude: area.lng }, radius: 5000 } },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const error = (await res.json().catch(() => null)) as { error?: { message?: string; status?: string } } | null;
    stop(`Google said no (${res.status} ${error?.error?.status ?? ""}): ${(error?.error?.message ?? "no reason given").replaceAll(key!, "[key]")}`);
  }
  return ((await res.json()) as { places?: CheckPlace[] }).places ?? [];
}

console.log(`${jobs.length} ${jobs.length === 1 ? "search" : "searches"} around ${chosen.map((a) => a.name).join(", ")}...`);
const results: { dish: string; area: Area; places: CheckPlace[] }[] = [];
// A few at a time: quick, without tripping Google's per-minute limit.
for (let i = 0; i < jobs.length; i += 5)
  results.push(...(await Promise.all(jobs.slice(i, i + 5).map(async ({ dish, area }) => ({ dish: dish.en, area, places: await search(dish, area) })))));

console.log(summarise(results));
