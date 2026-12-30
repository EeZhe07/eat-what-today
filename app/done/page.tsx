"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleCredit } from "@/components/GoogleCredit";
import { Header } from "@/components/Header";
import { Slip } from "@/components/OrderChit";
import { DishPicture } from "@/components/DishPicture";
import { getDish } from "@/lib/dishes";
import { dishName, hoursText } from "@/lib/format";
import { directionsUrl, searchUrl } from "@/lib/mapsLinks";
import { places } from "@/lib/places";
import { useReady, useStore, useT } from "@/lib/store";
import { klNow } from "@/lib/time";
import type { Restaurant } from "@/lib/types";

export default function DonePage() {
  const ready = useReady();
  const t = useT();
  const { decision, place, travel, lang } = useStore();
  const [shop, setShop] = useState<Restaurant | null>(null);
  const [now] = useState(() => klNow());

  useEffect(() => {
    if (decision) places.get(decision.shopId, place).then(setShop, () => setShop(null));
  }, [decision, place]);

  const dish = decision && getDish(decision.dishId);
  if (!ready || !dish || !shop)
    return (<><Header /><main className="px-5"><Link href="/" className="btn btn-main mt-5">{t.done.home}</Link></main></>);

  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col px-5 pb-6">
        <h1 className="text-[2.75rem]">{t.done.title}</h1>
        <div className="relative my-6 -rotate-1">
          <Slip
            className="pb-20"
            lines={[
              { label: t.chit.dish, value: dishName(dish, lang) },
              { label: t.chit.shop, value: shop.name },
              { label: t.chit.open, value: hoursText(shop, now, t) },
            ]}
            foot={<GoogleCredit shops={[shop]} className="rotate-1" />}
          />
          <div className="absolute bottom-3 left-5"><DishPicture dish={dish} size={56} /></div>
          <span className="stamp">{t.done.stamp}</span>
        </div>
        {decision.how === "delivery" && (
          <p role="status" className="mb-3 text-lg font-semibold leading-snug">
            {window.location.hash === "#type" ? t.done.copyFail(shop.name) : t.done.copied(shop.name)}
          </p>
        )}
        {!shop.sample && <a href={directionsUrl(shop, travel)} target="_blank" rel="noreferrer" className="link self-start">{t.done.again}</a>}
        {shop.sample && (
          <>
            <p className="leading-snug">{t.done.sample}</p>
            <a href={searchUrl(dish, place)} target="_blank" rel="noreferrer" className="link self-start">{t.done.real}</a>
          </>
        )}
        <Link href="/" className="btn btn-main mt-auto">{t.done.home}</Link>
      </main>
    </>
  );
}
