"use client";

import { dishName } from "@/lib/format";
import { searchUrl, shopUrl } from "@/lib/mapsLinks";
import type { Problem } from "@/lib/places";
import { useStore, useT, wentToMaps } from "@/lib/store";
import type { Dish } from "@/lib/types";

/** Google didn't answer. Say why, and still give a way to find the food, or the one shop in `shopId`. */
export function Trouble({ problem, dishes, retry, shopId }: { problem: Problem; dishes: Dish[]; retry: () => void; shopId?: string }) {
  const t = useT();
  const { place, lang } = useStore();
  return (
    <>
      <p role="alert" className="mt-2 text-lg leading-snug">{t.trouble[problem]}</p>
      <div className="mt-5 grid gap-3">
        {dishes.map((d) => (
          <a key={d.id} href={shopId ? shopUrl(d, shopId) : searchUrl(d, place)} target="_blank" rel="noreferrer" className="btn btn-main" onClick={() => wentToMaps(d.id, shopId)}>
            {shopId ? t.shop.onMaps : t.trouble.maps(dishName(d, lang))}
          </a>
        ))}
        <button className="btn btn-quiet" onClick={retry}>{t.trouble.again}</button>
      </div>
    </>
  );
}
