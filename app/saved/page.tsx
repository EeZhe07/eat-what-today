"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Plate } from "@/components/Plate";
import { SampleTag } from "@/components/ShopFacts";
import { getDish } from "@/lib/dishes";
import { dishName, hoursText, problemText } from "@/lib/format";
import { ANY_BUDGET, dietProblem } from "@/lib/matchDishes";
import { places } from "@/lib/places";
import { EMPTY_ORDER, toggle, update, useReady, useStore, useT } from "@/lib/store";
import { klNow } from "@/lib/time";
import type { Restaurant } from "@/lib/types";

export default function SavedPage() {
  const router = useRouter();
  const ready = useReady();
  const t = useT();
  const { savedDishes, savedShops, place, travel, diet, lang } = useStore();
  const [shops, setShops] = useState<Restaurant[]>([]);
  const [now] = useState(() => klNow());

  useEffect(() => {
    let current = true;
    Promise.all(savedShops.map((id) => places.get(id, place))).then((r) => current && setShops(r.filter((x) => x !== null)));
    return () => { current = false; };
  }, [savedShops, place]);

  const find = (id: string) => {
    update((s) => ({ order: { ...EMPTY_ORDER, cuisine: "any", budget: ANY_BUDGET, dishes: [id], seed: s.order.seed + 1 }, whereNext: "/results" }));
    router.push(place && travel ? "/results" : "/where");
  };

  if (!ready) return <Header />;
  const dishes = savedDishes.flatMap((id) => getDish(id) ?? []);

  return (
    <>
      <Header />
      <main className="px-5 pb-8">
        <h1>{t.saved.title}</h1>
        {!dishes.length && !savedShops.length && (
          <>
            <h2 className="mt-5">{t.saved.empty}</h2>
            <p className="mt-1 leading-snug text-ink-soft">{t.saved.emptySub}</p>
            <Link href="/choose/cuisine" className="btn btn-main mt-5" onClick={() => update(() => ({ order: EMPTY_ORDER }))}>{t.home.choose}</Link>
          </>
        )}
        {dishes.length > 0 && <h2 className="mt-5">{t.saved.dishes}</h2>}
        <ul>
          {dishes.map((d) => {
            const problem = dietProblem(d, diet);
            const name = dishName(d, lang);
            return (
              <li key={d.id} className="flex items-center gap-3 border-b border-marble-deep py-3">
                <Plate dish={d} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold leading-tight">{name}</p>
                  {problem ? <p className="text-[0.9375rem] leading-snug">{t.dishes.blocked(name, problemText(problem, t))}</p> : <button className="link" onClick={() => find(d.id)}>{t.saved.find}</button>}
                </div>
                <button className="link px-1" aria-label={`${t.saved.remove} ${name}`} onClick={() => update((s) => ({ savedDishes: toggle(s.savedDishes, d.id) }))}>{t.saved.remove}</button>
              </li>
            );
          })}
        </ul>
        {shops.length > 0 && <h2 className="mt-7">{t.saved.shops}</h2>}
        <ul>
          {shops.map((s) => {
            const dish = getDish(s.dishId);
            return (
            <li key={s.id} className="flex items-center gap-3 border-b border-marble-deep py-3">
              <Link href={`/place/${encodeURIComponent(s.id)}`} className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-tight">{s.name}{s.sample && <SampleTag />}</span>
                <span className="block text-ink-soft">{dish && t.shop.serves(dishName(dish, lang))}</span>
                <span className="block text-ink-soft">{hoursText(s, now, t)}</span>
              </Link>
              <button className="link px-1" aria-label={`${t.saved.remove} ${s.name}`} onClick={() => update((x) => ({ savedShops: toggle(x.savedShops, s.id) }))}>{t.saved.remove}</button>
            </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
