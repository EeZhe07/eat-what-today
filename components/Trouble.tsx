"use client";

import { dishName } from "@/lib/format";
import { searchUrl } from "@/lib/mapsLinks";
import type { Problem } from "@/lib/places";
import { useStore, useT } from "@/lib/store";
import type { Dish } from "@/lib/types";

/** Google didn't answer. Say why, and still give a way to find the food. */
export function Trouble({ problem, dishes, retry }: { problem: Problem; dishes: Dish[]; retry: () => void }) {
  const t = useT();
  const { place, lang } = useStore();
  return (
    <>
      <p role="alert" className="mt-2 text-lg leading-snug">{t.trouble[problem]}</p>
      <div className="mt-5 grid gap-3">
        {dishes.map((d) => (
          <a key={d.id} href={searchUrl(d, place)} target="_blank" rel="noreferrer" className="btn btn-main">{t.trouble.maps(dishName(d, lang))}</a>
        ))}
        <button className="btn btn-quiet" onClick={retry}>{t.trouble.again}</button>
      </div>
    </>
  );
}
