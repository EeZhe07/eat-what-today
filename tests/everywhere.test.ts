import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { POST } from "@/app/api/shops/route";
import { ANY_BUDGET } from "@/lib/matchDishes";
import { AREAS, covered, distanceKm, offset } from "@/lib/geo";
import { seeded } from "@/lib/random";
import { reach, trainNear } from "@/lib/travel";
import type { Diet, LatLng } from "@/lib/types";
import { justPick } from "./sample";

/** Random spots in every state we cover, the same ones each run. */
const SPOTS_PER_STATE = 40;
const STATES = [...new Set(AREAS.map((a) => a.state))];
const KLANG_VALLEY = ["Kuala Lumpur", "Putrajaya", "Selangor"];

function spots(state: string): LatLng[] {
  const r = seeded(`spots ${state}`);
  const mine = AREAS.filter((a) => a.state === state);
  // Up to 20 km from one of its areas, in any direction: towns, villages and roads between them.
  return Array.from({ length: SPOTS_PER_STATE }, () => offset(mine[Math.floor(r() * mine.length)], r() * 20, r() * 2 * Math.PI));
}

const free: Diet = { noPork: false, vegetarian: false, halal: false, allergies: [] };
const lunch = { day: 3, minute: 750 };
const ask = (p: LatLng) =>
  POST(new Request("http://test/api/shops", { method: "POST", body: JSON.stringify({ dish: "nasi-lemak", lat: p.lat, lng: p.lng, maxKm: 10 }) }));

describe.each(STATES)("random spots in %s", (state) => {
  const here = spots(state);
  let key: string | undefined;
  beforeAll(() => {
    // No key, so our server stops just before Google: a covered spot gets "setup", not "down".
    key = process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.GOOGLE_MAPS_API_KEY;
  });
  afterAll(() => {
    if (key !== undefined) process.env.GOOGLE_MAPS_API_KEY = key;
  });

  it("count as covered, and our server takes them", async () => {
    for (const p of here) {
      expect(covered(p), `${p.lat}, ${p.lng}`).toBe(true);
      const answer = await ask(p);
      expect(await answer.json(), `${p.lat}, ${p.lng}`).toEqual({ problem: "setup" });
    }
  });

  it("show areas within reach first when they choose a place", () => {
    for (const p of here) {
      const six = [...AREAS].sort((a, b) => distanceKm(p, a) - distanceKm(p, b)).slice(0, 6);
      expect(distanceKm(p, six[0]), `${p.lat}, ${p.lng}`).toBeLessThanOrEqual(20);
    }
  });

  it("get a lunch from just pick, driving up to 10 km", async () => {
    const picks = await Promise.all(
      here.map((near, i) =>
        justPick({ near, ...reach({ way: "drive", driveKm: 10 }), budget: ANY_BUDGET, diet: free, recent: [], noDishes: [], noShops: [], now: lunch, random: seeded(state + i) }),
      ),
    );
    for (const [i, pick] of picks.entries()) {
      expect(pick, `${here[i].lat}, ${here[i].lng}`).toBeTruthy();
      expect(pick!.shop.distanceKm).toBeLessThanOrEqual(10);
    }
  });

  it.runIf(!KLANG_VALLEY.includes(state))("don't offer MRT or LRT", () => {
    for (const p of here) expect(trainNear(p), `${p.lat}, ${p.lng}`).toBe(false);
  });
});

describe("spots outside", () => {
  it("are turned away by our server", async () => {
    for (const p of [{ lat: 6.12, lng: 100.37 }, { lat: 3.808, lng: 103.326 }, { lat: 1.35, lng: 103.82 + 0.2 }]) {
      if (covered(p, 5)) continue;
      expect((await ask(p)).status).toBe(400);
    }
    expect((await ask({ lat: 6.12, lng: 100.37 })).status).toBe(400);
  });
});
