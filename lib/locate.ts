import { distanceKm, KL, KLANG_VALLEY_KM } from "./geo";
import { getState, update, type Place } from "./store";

/** fail: the phone wouldn't say where it is. far: it's outside Klang Valley. */
export type NoPlace = "fail" | "far";

/** People move between meals, so a spot from the phone is only trusted for this long. */
const FRESH_MS = 10 * 60_000;
/** Phones wobble. Within this they haven't moved, and the same search isn't used up twice. */
const SAME_KM = 0.2;

/** Only spots from the phone go old. An area they chose by hand stays until they change it. */
export const isOld = (place: Place | null, now = Date.now()) => !!place?.gps && now - (place.at ?? 0) > FRESH_MS;

let asking: Promise<NoPlace | null> | null = null;

/** Asks the phone where they are now and remembers it. Gives back what went wrong, or null. */
export function findMe(): Promise<NoPlace | null> {
  asking ??= ask().finally(() => { asking = null; });
  return asking;
}

function ask(): Promise<NoPlace | null> {
  const before = getState().place;
  return new Promise((done) => {
    // If they chose an area while we waited, that wins.
    const changed = () => getState().place !== before;
    if (!navigator.geolocation) return done("fail");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (changed()) return done(null);
        const here = { lat: coords.latitude, lng: coords.longitude };
        if (distanceKm(here, KL) > KLANG_VALLEY_KM) return done("far");
        const spot = before?.gps && distanceKm(here, before) < SAME_KM ? before : here;
        update(() => ({ place: { lat: spot.lat, lng: spot.lng, label: "gps", gps: true, at: Date.now() } }));
        done(null);
      },
      () => done(changed() ? null : "fail"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
