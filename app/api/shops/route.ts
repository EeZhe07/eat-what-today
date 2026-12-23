import { getDish } from "@/lib/dishes";
import { FIELDS, searchBody, toShop, type GooglePlace } from "@/lib/google";
import { KL, KLANG_VALLEY_KM, distanceKm } from "@/lib/geo";
import { askGoogle, failed, reply } from "./google";

const isNumber = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

/** Shops for one dish. The location is in the body, so it stays out of web addresses and logs. */
export async function POST(request: Request) {
  const q = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const dish = typeof q?.dish === "string" ? getDish(q.dish) : undefined;
  if (!q || !dish || !dish.en || !isNumber(q.lat) || !isNumber(q.lng) || !isNumber(q.maxKm)) return reply({ problem: "down" }, 400);
  const near = { lat: q.lat, lng: q.lng };
  if (distanceKm(near, KL) > KLANG_VALLEY_KM + 5) return reply({ problem: "down" }, 400);

  const answer = await askGoogle<{ places?: GooglePlace[] }>(
    "places:searchText",
    FIELDS.map((f) => `places.${f}`).join(","),
    searchBody(dish, near, q.maxKm, q.openOnly !== false),
  );
  if (failed(answer)) return reply(answer, 503);
  return reply({ shops: (answer?.places ?? []).flatMap((p, i) => toShop(p, dish.id, i) ?? []) });
}
