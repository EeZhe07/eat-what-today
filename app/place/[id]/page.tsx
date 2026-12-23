"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Plate } from "@/components/Plate";
import { ShopActions } from "@/components/ShopActions";
import { SampleTag, ShopFacts } from "@/components/ShopFacts";
import { getDish } from "@/lib/dishes";
import { places } from "@/lib/places";
import { clock, dishLine, dishName } from "@/lib/format";
import { toggle, update, useReady, useStore, useT } from "@/lib/store";
import type { Strings } from "@/lib/strings";
import { klNow } from "@/lib/time";
import type { Period, Restaurant } from "@/lib/types";

function readId(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const dayText = (p: Period[], t: Strings) =>
  !p.length ? t.shop.closed : p.map((x) => (x.open === 0 && x.close === 1440 ? t.shop.openAll : t.shop.range(clock(x.open, t), clock(x.close, t)))).join(t.comma);

export default function PlacePage() {
  const id = readId(useParams<{ id: string }>().id);
  const ready = useReady();
  const t = useT();
  const { place, savedShops, lang } = useStore();
  const [shop, setShop] = useState<Restaurant | null | undefined>(undefined);
  const [now] = useState(() => klNow());

  useEffect(() => {
    if (ready) places.get(id, place).then(setShop);
  }, [ready, id, place]);

  if (shop === undefined) return (<><Header /><p role="status" className="px-5 text-lg">{t.results.loading}</p></>);
  const dish = shop && getDish(shop.dishId);
  if (!shop || !dish) return (<><Header /><main className="px-5"><h1>{t.shop.missing}</h1></main></>);
  const saved = savedShops.includes(shop.id);

  return (
    <>
      <Header />
      <main className="px-5 pb-6">
        <div className="flex items-start justify-between gap-4">
          <h1>{shop.name}{shop.sample && <SampleTag />}</h1>
          <Plate dish={dish} size={76} />
        </div>
        <p className="mt-1 text-lg font-semibold text-jade">{t.shop.serves(dishName(dish, lang))}</p>
        <p className="mb-4 leading-snug">{dishLine(dish, t, lang)}</p>
        <ShopFacts shop={shop} now={now} />
        <button className="link mt-1" aria-pressed={saved} onClick={() => update((s) => ({ savedShops: toggle(s.savedShops, shop.id) }))}>
          {saved ? t.shop.saved : t.shop.save}
        </button>

        <h2 className="mt-5">{t.shop.phone}</h2>
        <p>{shop.phone ?? t.shop.noPhone}</p>
        <h2 className="mt-5">{t.shop.menu}</h2>
        <p className="leading-snug">{t.shop.menuNote}</p>
        <h2 className="mt-5">{t.shop.hours}</h2>
        <table className="mt-1 w-full">
          <tbody>
            {shop.hours.map((p, d) => (
              <tr key={d} className={d === now.day ? "font-bold" : ""} aria-current={d === now.day ? "date" : undefined}>
                <th scope="row" className="py-0.5 text-left [font-weight:inherit]">{t.shop.days[d]}</th>
                <td className="text-right tabular-nums">{dayText(p, t)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
      <div className="sticky bottom-0 mt-auto bg-marble px-5 pb-5 pt-3"><ShopActions shop={shop} /></div>
    </>
  );
}
