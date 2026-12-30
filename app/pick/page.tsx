"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { GoogleCredit } from "@/components/GoogleCredit";
import { Header } from "@/components/Header";
import { Slip } from "@/components/OrderChit";
import { DishPicture } from "@/components/DishPicture";
import { ShopActions } from "@/components/ShopActions";
import { SampleTag } from "@/components/ShopFacts";
import { Trouble } from "@/components/Trouble";
import { getDish } from "@/lib/dishes";
import { dishLine, dishName, dishOtherName, distanceText, hoursText, likedText, priceText, travelText } from "@/lib/format";
import { justPick } from "@/lib/justPick";
import { findMe, isOld } from "@/lib/locate";
import { places, type Problem } from "@/lib/places";
import { EMPTY_ORDER, getState, recentDishes, update, useReady, useStore, useT, type Pick } from "@/lib/store";
import { badShops, goodShops, tasteScore } from "@/lib/taste";
import { klNow } from "@/lib/time";
import { canGo, reach } from "@/lib/travel";
import type { Dish, Restaurant } from "@/lib/types";

const PATIENCE = 3;

export default function PickPage() {
  const router = useRouter();
  const ready = useReady();
  const t = useT();
  const { pick, place, travel, history, lang } = useStore();
  const [shop, setShop] = useState<Restaurant | null>(null);
  const [mode, setMode] = useState<"finding" | "busy" | "shown" | "tired" | "none" | "trouble">("busy");
  const [trouble, setTrouble] = useState<{ dish: Dish; problem: Problem } | null>(null);
  const [now] = useState(() => klNow());
  const started = useRef(false);
  const here = useRef(false);

  useEffect(() => {
    here.current = true;
    return () => { here.current = false; };
  }, []);

  const run = useCallback(async (from: Partial<Pick>, keepDish?: string) => {
    if (isOld(getState().place)) {
      setMode("finding");
      const wrong = await findMe();
      if (!here.current) return;
      // Better to ask than to send them somewhere near yesterday's lunch.
      if (wrong) {
        update(() => ({ whereNext: "/pick" }));
        return router.replace(`/where#${wrong}`);
      }
    }
    const s = getState();
    if (!s.place || !s.travel) return;
    if (!canGo(s.travel, s.place)) {
      // No MRT or LRT here, so ask how they're going before spending any searches.
      update(() => ({ pick: null, whereNext: "/pick" }));
      return router.replace("/where");
    }
    setMode("busy");
    const noDishes = from.noDishes ?? [];
    const noShops = from.noShops ?? [];
    const found = await justPick({
      near: s.place, ...reach(s.travel), budget: s.lastBudget, diet: s.diet,
      recent: recentDishes(s), taste: tasteScore(s.history), liked: goodShops(s.history), noDishes, noShops: [...noShops, ...badShops(s.history)], keepDish, now: klNow(),
    });
    if (!found) {
      update(() => ({ pick: null }));
      return setMode("none");
    }
    if ("problem" in found) {
      setTrouble(found);
      return setMode("trouble");
    }
    update(() => ({
      pick: { dishId: found.dish.id, shopId: found.shop.id, switched: found.switched, noDishes, noShops, rejections: from.rejections ?? 0 },
    }));
    setShop(found.shop);
    setMode("shown");
  }, [router]);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const s = getState();
    if (!s.place || !s.travel) {
      update(() => ({ whereNext: "/pick" }));
      router.replace("/where");
    } else if (s.pick) {
      // Coming back from shop details: show the same pick again.
      places.get(s.pick.shopId, s.place).then((r) => {
        if (!r) return run({});
        setShop(r);
        setMode("shown");
      }, () => run({}));
    } else run({});
  }, [ready, router, run]);

  const reject = (what: "dish" | "shop") => {
    if (!pick) return;
    const next = {
      ...pick,
      noDishes: what === "dish" ? [...pick.noDishes, pick.dishId] : pick.noDishes,
      noShops: what === "shop" ? [...pick.noShops, pick.shopId] : pick.noShops,
      rejections: pick.rejections + 1,
    };
    if (next.rejections >= PATIENCE) {
      update(() => ({ pick: next }));
      return setMode("tired");
    }
    run(next, what === "shop" ? pick.dishId : undefined);
  };

  const helpMe = () => {
    update(() => ({ order: { ...EMPTY_ORDER, seed: Date.now() % 1e6 }, pick: null }));
    router.push("/choose/cuisine");
  };

  const dish = pick && getDish(pick.dishId);

  if (mode === "none")
    return (
      <>
        <Header />
        <main className="px-5">
          <h1>{t.pick.none}</h1>
          <p className="mt-2 text-lg leading-snug text-ink-soft">{t.pick.noneSub}</p>
          <div className="mt-6 grid gap-3">
            <Link href="/where" className="btn btn-main" onClick={() => update(() => ({ whereNext: "/pick" }))}>{t.pick.where}</Link>
            <button className="btn btn-quiet" onClick={helpMe}>{t.home.choose}</button>
          </div>
        </main>
      </>
    );

  // No shop list, but the dish is settled, and that's the hard part.
  if (mode === "trouble" && trouble) {
    const other = dishOtherName(trouble.dish, lang);
    const why = likedText(history, trouble.dish, t, lang);
    return (
      <>
        <Header />
        <main className="px-5">
          <h1>{t.pick.title}</h1>
          <div className="my-5 -rotate-1">
            <Slip lines={[]}>
              <div className="flex items-center gap-4">
                <DishPicture dish={trouble.dish} size={92} />
                <div className="min-w-0">
                  <p className="pen text-[2.75rem] leading-[0.95]">{dishName(trouble.dish, lang)}</p>
                  {other && <p lang={lang === "zh" ? "en" : "zh-Hans"} className="mt-1 font-semibold">{other}</p>}
                </div>
              </div>
            </Slip>
          </div>
          {why && <p className="mb-4 text-lg font-semibold leading-snug">{why}</p>}
          <Trouble problem={trouble.problem} dishes={[trouble.dish]} retry={() => run(pick ?? {}, trouble.dish.id)} />
        </main>
      </>
    );
  }

  if (mode === "tired")
    return (
      <>
        <Header />
        <main className="px-5">
          <h1>{t.pick.tired}</h1>
          <p className="mt-2 text-lg leading-snug text-ink-soft">{t.pick.tiredSub}</p>
          <div className="mt-6 grid gap-3">
            <button className="btn btn-main" onClick={helpMe}>{t.home.choose}</button>
            <button className="btn btn-quiet" onClick={() => run({ ...pick, rejections: 0 })}>{t.pick.keep}</button>
          </div>
        </main>
      </>
    );

  if (mode === "finding" || mode === "busy" || !dish || !shop || !place || !travel)
    return (<><Header /><p role="status" className="px-5 text-lg">{mode === "finding" ? t.where.gpsBusy : t.pick.loading}</p></>);

  const other = dishOtherName(dish, lang);
  const liked = goodShops(history).has(shop.id);
  const why = liked ? t.ate.here : likedText(history, dish, t, lang);
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col px-5 pb-6">
        <h1>{t.pick.title}</h1>
        {pick.switched && <p role="status" className="mt-2 leading-snug">{t.pick.switched}</p>}
        <div className="my-5 -rotate-1" key={shop.id}>
          <Slip
            lines={[
              { label: t.chit.shop, value: shop.name, writeAt: 0.45 },
              { label: t.chit.price, value: priceText(shop, t), writeAt: 0.65 },
              { label: t.chit.open, value: hoursText(shop, now, t), writeAt: 0.85 },
              { label: t.chit.near, value: distanceText(shop, travel, t), writeAt: 1.05, wrap: true },
            ]}
            foot={<GoogleCredit shops={[shop]} className="rotate-1" />}
            className="flex flex-col-reverse gap-3 pt-6"
          >
            <div className="flex items-center gap-4">
              <DishPicture dish={dish} size={92} />
              <div className="min-w-0">
                <p className="pen pen-write text-[2.75rem] leading-[0.95]">{dishName(dish, lang)}</p>
                {other && <p lang={lang === "zh" ? "en" : "zh-Hans"} className="mt-1 font-semibold">{other}</p>}
              </div>
            </div>
          </Slip>
        </div>
        {why && <p className="text-lg font-semibold leading-snug">{why}</p>}
        <p className="text-lg leading-snug">{dishLine(dish, t, lang)}</p>
        {!shop.named && !liked && <p className="mt-2 font-semibold leading-snug">{t.shop.unsure(dishName(dish, lang))}</p>}
        <p className="mt-1">
          <Link href={`/place/${encodeURIComponent(shop.id)}`} className="link">{t.pick.details}</Link>
          {shop.sample && <SampleTag />}
        </p>
        <div className="mt-auto pt-5">
          <ShopActions shop={shop} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button className="link justify-center" onClick={() => reject("dish")}>{t.pick.notFood}</button>
            <button className="link justify-center" onClick={() => reject("shop")}>{t.pick.notShop}</button>
          </div>
        </div>
        <span className="sr-only">{travelText(travel, place, t, lang)}</span>
      </main>
    </>
  );
}
