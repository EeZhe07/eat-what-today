"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Plate } from "@/components/Plate";
import { SampleTag, ShopFacts } from "@/components/ShopFacts";
import { getDish } from "@/lib/dishes";
import { dishName, travelText } from "@/lib/format";
import { ANY_BUDGET } from "@/lib/matchDishes";
import { places } from "@/lib/places";
import { nearestShop, rankRestaurants, RESULT_SIZE, topShops, type ShopFilter } from "@/lib/rankRestaurants";
import { update, useReady, useStore, useT } from "@/lib/store";
import { klNow } from "@/lib/time";
import { reach } from "@/lib/travel";
import type { Restaurant, Travel } from "@/lib/types";

const WIDER: Record<number, number> = { 5: 10, 10: 20, 20: 50 };

export default function ResultsPage() {
  const router = useRouter();
  const ready = useReady();
  const t = useT();
  const { order, place, travel, diet, lang } = useStore();
  const [shops, setShops] = useState<Restaurant[] | null>(null);
  const [now] = useState(() => klNow());
  const [closedToo, setClosedToo] = useState(false);
  const [unknownToo, setUnknownToo] = useState(false);
  const ids = order.dishes.join("|");
  const set = !!place && !!travel;

  useEffect(() => {
    if (!ready || !ids) return;
    if (!place || !set) {
      update(() => ({ whereNext: "/results" }));
      router.replace("/where");
      return;
    }
    let current = true;
    const dishes = ids.split("|").flatMap((id) => getDish(id) ?? []);
    Promise.all(dishes.map((d) => places.search(d, place))).then((r) => current && setShops(r.flat()));
    return () => { current = false; };
  }, [ready, ids, place, set, router]);

  if (!ready) return <Header />;
  if (!ids)
    return (
      <>
        <Header />
        <main className="px-5">
          <h1>{t.results.noDish}</h1>
          <Link href="/choose/cuisine" className="btn btn-main mt-5">{t.home.choose}</Link>
        </main>
      </>
    );
  if (!place || !travel || !shops) return (<><Header /><p role="status" className="px-5 text-lg">{t.results.loading}</p></>);

  const filter: ShopFilter = {
    ...reach(travel),
    openOnly: !closedToo,
    halalOnly: diet.halal && !unknownToo,
    budget: order.budget ?? ANY_BUDGET,
    now,
  };
  const ranked = rankRestaurants(shops, filter);
  const top = topShops(ranked);
  const closed = closedToo ? 0 : rankRestaurants(shops, { ...filter, openOnly: false }).length - ranked.length;

  // Ticked dishes with nothing in reach: say so, and show the closest one there is.
  const far = order.dishes
    .filter((id) => !ranked.some((r) => r.dishId === id))
    .flatMap((id) => {
      const dish = getDish(id);
      return dish ? [{ dish, shop: nearestShop(shops, id, filter) }] : [];
    });
  const go = (next: Partial<Travel>) => update(() => ({ travel: { ...travel, ...next }, pick: null }));

  return (
    <>
      <Header />
      <main className="px-5 pb-8">
        <h1>{top.length ? t.results.title(top.length) : far.some((f) => f.shop) ? t.results.farTitle : t.results.none}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 leading-snug text-ink-soft">
          {travelText(travel, place, t, lang)}
          <Link href="/where" className="link text-ink" onClick={() => update(() => ({ whereNext: "back" }))}>{t.change}</Link>
        </p>

        <ol className="mt-3">
          {top.map((s, i) => <ShopCard key={s.id} shop={s} now={now} best={i === 0} />)}
        </ol>

        {far.map(({ dish, shop }) => (
          <section key={dish.id} className="mt-5">
            <p className="font-semibold leading-snug">
              {t.results.far[travel.way](dishName(dish, lang))} {shop && t.results.nearest(t.shop.distance(shop.distanceKm))}
            </p>
            {shop && <ul><ShopCard shop={shop} now={now} /></ul>}
          </section>
        ))}

        {(top.length < RESULT_SIZE || far.length > 0) && (
          <div className="mt-6 grid gap-3">
            {far.length > 0 && <Link href="/choose/dishes" className="btn btn-main">{t.results.otherDish}</Link>}
            {closed > 0 && (
              <>
                <p className="leading-snug">{t.results.noneOpen(closed)}</p>
                <button className="btn btn-quiet" onClick={() => setClosedToo(true)}>{t.results.showClosed}</button>
              </>
            )}
            {travel.way === "drive" && WIDER[travel.driveKm] && (
              <button className="btn btn-quiet" onClick={() => go({ driveKm: WIDER[travel.driveKm] })}>{t.results.widen(WIDER[travel.driveKm])}</button>
            )}
            {travel.way !== "drive" && <button className="btn btn-quiet" onClick={() => go({ way: "drive" })}>{t.results.drive2}</button>}
            {diet.halal && !unknownToo && <button className="btn btn-quiet" onClick={() => setUnknownToo(true)}>{t.results.halalUnknown}</button>}
          </div>
        )}
      </main>
    </>
  );
}

function ShopCard({ shop, now, best = false }: { shop: Restaurant; now: { day: number; minute: number }; best?: boolean }) {
  const t = useT();
  const { lang } = useStore();
  const dish = getDish(shop.dishId);
  if (!dish) return null;
  return (
    <li>
      <Link href={`/place/${encodeURIComponent(shop.id)}`} className={best ? "mb-2 block rounded-xl bg-white p-4 active:bg-mint" : "block border-b border-marble-deep py-4 active:bg-mint"}>
        {best && <p className="mb-2 inline-block rounded bg-jade px-2 py-0.5 text-sm font-semibold text-white">{t.results.best}</p>}
        <div className="flex gap-3">
          <div className="min-w-0 flex-1">
            <h2 className={best ? "text-2xl leading-tight" : "text-xl leading-tight"}>{shop.name}{shop.sample && <SampleTag />}</h2>
            <p className="mb-1.5 mt-0.5 font-semibold text-jade">{t.shop.serves(dishName(dish, lang))}</p>
            <ShopFacts shop={shop} now={now} />
          </div>
          <Plate dish={dish} size={best ? 72 : 52} />
        </div>
      </Link>
    </li>
  );
}
