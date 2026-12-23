import { FIELDS, toShop, type GooglePlace } from "@/lib/google";
import { isPlaceId } from "@/lib/shopId";
import { askGoogle, failed, reply } from "../google";

/** One shop, for reopening a saved one. `shop` is null when Google no longer has it. */
export async function GET(_request: Request, { params }: { params: Promise<{ placeId: string }> }) {
  const { placeId } = await params;
  if (!isPlaceId(placeId)) return reply({ shop: null });
  const answer = await askGoogle<GooglePlace>(`places/${placeId}?languageCode=en&regionCode=MY`, FIELDS.join(","));
  if (failed(answer)) return reply(answer, 503);
  // The caller knows which dish it was for.
  return reply({ shop: answer && toShop(answer, "") });
}
