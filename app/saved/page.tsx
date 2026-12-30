"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleCredit } from "@/components/GoogleCredit";
import { Header } from "@/components/Header";
import { DishPicture } from "@/components/DishPicture";
import { PeekingDish } from "@/components/PeekingDish";
import { SampleTag } from "@/components/ShopFacts";
import { getDish } from "@/lib/dishes";
import { blockedText, dishName, hoursText } from "@/lib/format";
import { ANY_BUDGET, dietProblem } from "@/lib/matchDishes";
import { shopUrl } from "@/lib/mapsLinks";
import { places, problemOf, type Problem } from "@/lib/places";
import { EMPTY_ORDER, toggle, update, useReady, useStore, useT, wentToMaps } from "@/lib/store";
import { goodShops } from "@/lib/taste";
import { klNow } from "@/lib/time";
import type { Restaurant } from "@/lib/types";

/** Google's names can't be kept on the phone, so each saved shop shown is one lookup. */
const FEW = 3;

export default function SavedPage() {
  const router = useRouter();
  const ready = useReady();
  const t = useT();
  const { savedDishes, savedShops, place, travel, diet, history, lang } = useStore();
  // Null means Google no longer has it.
  const [shops, setShops] = useState<{ id: string; shop: Restaurant | Problem | null }[]>([]);
  const [showing, setShowing] = useState(FEW);
  const [now] = useState(() => klNow());

  useEffect(() => {
    let current = true;
    // Newest first, as those are the likeliest to be wanted.
    Promise.all([...savedShops].reverse().slice(0, showing).map(async (id) => ({ id, shop: await places.get(id, place).catch(problemOf) }))).then((r) => current && setShops(r));
    return () => { current = false; };
  }, [savedShops, showing, place]);

  const find = (id: string) => {
    update((s) => ({ order: { ...EMPTY_ORDER, cuisine: "any", budget: ANY_BUDGET, dishes: [id], seed: s.order.seed + 1 }, whereNext: "/results" }));
    router.push(place && travel ? "/results" : "/where");
  };

  if (!ready) return <Header />;
  const liked = goodShops(history);
  const dishes = savedDishes.flatMap((id) => getDish(id) ?? []);
  const problem = shops.map((s) => s.shop).find((s) => typeof s === "string");

  return (
    <>
      <Header />
      <main className="px-5 pb-8">
        <h1>{t.saved.title}</h1>
        {!dishes.length && !savedShops.length && (
          <>
            <PeekingDish className="mx-auto mb-6 mt-10 block w-56" />
            <h2>{t.saved.empty}</h2>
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
                <DishPicture dish={d} size={68} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold leading-tight">{name}</p>
                  {problem ? <p className="text-[0.9375rem] leading-snug">{blockedText(d, problem, t, lang)}</p> : <button className="link" onClick={() => find(d.id)}>{t.saved.find}</button>}
                </div>
                <button className="link px-1" aria-label={`${t.saved.remove} ${name}`} onClick={() => update((s) => ({ savedDishes: toggle(s.savedDishes, d.id) }))}>{t.saved.remove}</button>
              </li>
            );
          })}
        </ul>
        {shops.length > 0 && <h2 className="mt-7">{t.saved.shops}</h2>}
        {problem && <p role="alert" className="mt-1 leading-snug">{t.trouble[problem]}</p>}
        <ul>
          {shops.map(({ id, shop: s }) => {
            const drop = () => update((x) => ({ savedShops: toggle(x.savedShops, id) }));
            const dish = getDish(id.split("~")[0]);
            if (!s || typeof s === "string") {
              const title = dish ? t.saved.placeFor(dishName(dish, lang)) : t.saved.shops;
              return (
                <li key={id} className="flex items-center gap-3 border-b border-marble-deep py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold leading-tight">{title}</p>
                    {!s && <p className="leading-snug text-ink-soft">{t.shop.missing}</p>}
                    {s && dish && <a href={shopUrl(dish, id)} target="_blank" rel="noreferrer" className="link" onClick={() => wentToMaps(dish.id, id)}>{t.shop.onMaps}</a>}
                  </div>
                  <button className="link px-1" aria-label={`${t.saved.remove} ${title}`} onClick={drop}>{t.saved.remove}</button>
                </li>
              );
            }
            return (
            <li key={s.id} className="flex items-center gap-3 border-b border-marble-deep py-3">
              <Link href={`/place/${encodeURIComponent(s.id)}`} className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-tight">{s.name}{s.sample && <SampleTag />}</span>
                <span className="block text-ink-soft">{dish && t.shop[s.named || liked.has(s.id) ? "serves" : "mayServe"](dishName(dish, lang))}</span>
                <span className="block text-ink-soft">{hoursText(s, now, t)}</span>
              </Link>
              <button className="link px-1" aria-label={`${t.saved.remove} ${s.name}`} onClick={drop}>{t.saved.remove}</button>
            </li>
            );
          })}
        </ul>
        {shops.length > 0 && savedShops.length > showing && (
          <button className="btn btn-quiet mt-4 w-full" onClick={() => setShowing(showing + FEW)}>{t.saved.more}</button>
        )}
        <div className="mt-3"><GoogleCredit shops={shops.flatMap(({ shop }) => (shop && typeof shop !== "string" ? [shop] : []))} /></div>
      </main>
    </>
  );
}
