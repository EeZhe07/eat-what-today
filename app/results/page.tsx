"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleCredit } from "@/components/GoogleCredit";
import { Header } from "@/components/Header";
import { DishPicture } from "@/components/DishPicture";
import { SampleTag, ShopFacts } from "@/components/ShopFacts";
import { Trouble } from "@/components/Trouble";
import { getDish } from "@/lib/dishes";
import { dishName, travelText } from "@/lib/format";
import { findMe, isOld } from "@/lib/locate";
import { ANY_BUDGET } from "@/lib/matchDishes";
import { places, problemOf, type Problem } from "@/lib/places";
import { nearestShop, passes, rankRestaurants, RESULT_SIZE, topShops, type ShopFilter } from "@/lib/rankRestaurants";
import { shopKey } from "@/lib/shopId";
import { update, useReady, useStore, useT } from "@/lib/store";
import { goodShops } from "@/lib/taste";
import { klNow } from "@/lib/time";
import { canGo, reach } from "@/lib/travel";
import type { Restaurant, Travel } from "@/lib/types";

const WIDER: Record<number, number> = { 5: 10, 10: 20, 20: 50 };

export default function ResultsPage() {
  const router = useRouter();
  const ready = useReady();
  const t = useT();
  const { order, place, travel, diet, history, lang } = useStore();
  const [found, setFound] = useState<{ search: string; shops: Restaurant[]; failed: string[]; problem?: Problem } | null>(null);
  const [tries, setTries] = useState(0);
  const [now] = useState(() => klNow());
  const [closedToo, setClosedToo] = useState(false);
  const [unknownToo, setUnknownToo] = useState(false);
  const ids = order.dishes.join("|");
  const set = !!place && !!travel;
  const maxKm = travel ? reach(travel).maxKm : 0;
  // No MRT or LRT here, so ask how they're going before spending any searches.
  const wayOk = !place || !travel || canGo(travel, place);
  // One answer per search. A slow answer to an older question is ignored.
  const search = [ids, place?.lat, place?.lng, maxKm, closedToo, tries].join(" ");

  useEffect(() => {
    if (!ready || !ids) return;
    if (!place || !set) {
      update(() => ({ whereNext: "/results" }));
      router.replace("/where");
      return;
    }
    let current = true;
    if (isOld(place)) {
      // Once we know where they are now, the place changes and this runs again.
      findMe().then((wrong) => {
        if (!current || !wrong) return;
        update(() => ({ whereNext: "/results" }));
        router.replace(`/where#${wrong}`);
      });
      return () => { current = false; };
    }
    if (!wayOk) {
      update(() => ({ whereNext: "/results" }));
      router.replace("/where");
      return;
    }
    const dishes = ids.split("|").flatMap((id) => getDish(id) ?? []);
    Promise.allSettled(dishes.map((d) => places.search(d, place, { maxKm, openOnly: !closedToo }))).then((r) => {
      if (!current) return;
      const bad = r.find((x) => x.status === "rejected");
      setFound({
        search,
        shops: r.flatMap((x) => (x.status === "fulfilled" ? x.value : [])),
        failed: dishes.filter((_, i) => r[i].status === "rejected").map((d) => d.id),
        problem: bad && problemOf(bad.reason),
      });
    });
    return () => { current = false; };
  }, [ready, ids, place, set, maxKm, wayOk, closedToo, search, router]);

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
  if (!place || !travel || found?.search !== search) return (<><Header /><p role="status" className="px-5 text-lg">{isOld(place) ? t.where.gpsBusy : t.results.loading}</p></>);

  const { shops, failed, problem } = found;
  const retry = () => setTries(tries + 1);
  const lost = failed.flatMap((id) => getDish(id) ?? []);
  if (problem && lost.length === order.dishes.length)
    return (
      <>
        <Header />
        <main className="px-5">
          <h1>{t.trouble.title}</h1>
          <Trouble problem={problem} dishes={lost} retry={retry} />
        </main>
      </>
    );

  const liked = goodShops(history);
  const filter: ShopFilter = {
    ...reach(travel),
    openOnly: !closedToo,
    halalOnly: diet.halal && !unknownToo,
    noPork: diet.noPork || diet.halal,
    budget: order.budget ?? ANY_BUDGET,
    now,
    liked,
  };
  const ranked = rankRestaurants(shops, filter);
  const top = topShops(ranked);
  // One shop can come up for two of the ticked dishes. It's listed once, with both.
  const serves = (s: Restaurant) => {
    const here = shops.filter((x) => shopKey(x.id) === shopKey(s.id));
    // If they liked the dish there, the shop sells it, whatever its name says.
    const names = (sure: boolean) => here.filter((x) => (x.named || liked.has(x.id)) === sure).flatMap((x) => { const d = getDish(x.dishId); return d ? dishName(d, lang) : []; }).join(t.comma);
    const [sure, maybe] = [names(true), names(false)];
    return [sure && t.shop.serves(sure), maybe && t.shop.mayServe(maybe)].filter(Boolean).join(t.comma);
  };

  // Ticked dishes with nothing in reach: say so, and show the closest one there is.
  const far = order.dishes
    .filter((id) => !failed.includes(id) && !shops.some((r) => r.dishId === id && passes(r, filter)))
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
          {top.map((s, i) => <ShopCard key={s.id} shop={s} serves={serves(s)} liked={liked.has(s.id)} now={now} best={i === 0} />)}
        </ol>

        {far.map(({ dish, shop }) => (
          <section key={dish.id} className="mt-5">
            <p className="font-semibold leading-snug">
              {t.results.far[travel.way](dishName(dish, lang))} {shop && t.results.nearest(t.shop.distance(shop.distanceKm))}
            </p>
            {shop && <ul><ShopCard shop={shop} serves={serves(shop)} liked={liked.has(shop.id)} now={now} /></ul>}
          </section>
        ))}

        <div className="mt-3"><GoogleCredit shops={[...top, ...far.flatMap((f) => f.shop ?? [])]} /></div>

        {/* The other dishes worked, so show those and offer this one again. */}
        {problem && (
          <section className="mt-5">
            <h2>{t.trouble.some(lost.map((d) => dishName(d, lang)).join(t.comma))}</h2>
            <Trouble problem={problem} dishes={lost} retry={retry} />
          </section>
        )}

        {(top.length < RESULT_SIZE || far.length > 0) && (
          <div className="mt-6 grid gap-3">
            {far.length > 0 && <Link href="/choose/dishes" className="btn btn-main">{t.results.otherDish}</Link>}
            {!closedToo && <button className="btn btn-quiet" onClick={() => setClosedToo(true)}>{t.results.showClosed}</button>}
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

function ShopCard({ shop, serves, liked, now, best = false }: { shop: Restaurant; serves: string; liked: boolean; now: { day: number; minute: number }; best?: boolean }) {
  const t = useT();
  const dish = getDish(shop.dishId);
  if (!dish) return null;
  return (
    <li>
      <Link href={`/place/${encodeURIComponent(shop.id)}`} className={best ? "press mb-3 block rounded-2xl bg-white p-4" : "block border-b border-marble-deep py-4 active:bg-white"}>
        <div className="mb-2.5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {best && <p className="mb-1.5 inline-block rounded-md bg-chilli px-2 py-0.5 text-sm font-semibold text-white">{t.results.best}</p>}
            <h2 className={best ? "text-2xl leading-tight" : "text-xl leading-tight"}>{shop.name}{shop.sample && <SampleTag />}</h2>
            <p className="mt-0.5 font-semibold text-jade">{serves}</p>
            {liked && <p className="mt-0.5 font-semibold leading-snug">{t.ate.here}</p>}
          </div>
          <DishPicture dish={dish} size={best ? 88 : 60} />
        </div>
        <ShopFacts shop={shop} now={now} />
      </Link>
    </li>
  );
}
