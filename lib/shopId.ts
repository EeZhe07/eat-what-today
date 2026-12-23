/**
 * A shop id is "<dish>~<Google place id>", so a saved or linked shop remembers which
 * dish it was for. Sample shops have more parts: "<dish>~<lat>~<lng>~<number>".
 */
const PLACE_ID = /^[\w-]{10,400}$/;

export const makeShopId = (dishId: string, placeId: string) => `${dishId}~${placeId}`;

/** Null for sample shops and anything that isn't a shop id. */
export function readShopId(id: string): { dishId: string; placeId: string } | null {
  const parts = id.split("~");
  return parts.length === 2 && parts[0] && PLACE_ID.test(parts[1]) ? { dishId: parts[0], placeId: parts[1] } : null;
}

/** The same shop has the same key, whichever dish it was found for. */
export const shopKey = (id: string) => readShopId(id)?.placeId ?? id;

export const isPlaceId = (text: string) => PLACE_ID.test(text);
