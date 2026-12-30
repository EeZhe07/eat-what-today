"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GoogleCredit } from "@/components/GoogleCredit";
import { Header } from "@/components/Header";
import { DishPicture } from "@/components/DishPicture";
import { SaveMark } from "@/components/SaveMark";
import { ShopActions } from "@/components/ShopActions";
import { SampleTag, ShopFacts } from "@/components/ShopFacts";
import { Trouble } from "@/components/Trouble";
import { getDish } from "@/lib/dishes";
import { findMe, isOld } from "@/lib/locate";
import { places, problemOf, type Problem } from "@/lib/places";
import { readShopId } from "@/lib/shopId";
import { clock, dishLine, dishName } from "@/lib/format";
import { toggle, update, useReady, useStore, useT } from "@/lib/store";
import type { Strings } from "@/lib/strings";
import { goodShops } from "@/lib/taste";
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
  const { place, savedShops, history, lang } = useStore();
  const [shop, setShop] = useState<Restaurant | null | undefined>(undefined);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [tries, setTries] = useState(0);
  const [now] = useState(() => klNow());

  useEffect(() => {
    if (!ready) return;
    let current = true;
    // Show the shop now, without a distance from where they used to be. That comes once the phone answers.
    const old = isOld(place);
    if (old) void findMe();
    places.get(id, old ? null : place).then(
      (s) => { if (current) { setShop(s); setProblem(null); } },
      (e) => { if (current) setProblem(problemOf(e)); },
    );
    return () => { current = false; };
  }, [ready, id, place, tries]);

  if (problem) {
    const wanted = getDish(readShopId(id)?.dishId ?? "");
    return (<><Header /><main className="px-5"><h1>{t.trouble.title}</h1><Trouble problem={problem} dishes={wanted ? [wanted] : []} shopId={id} retry={() => setTries(tries + 1)} /></main></>);
  }

  if (shop === undefined) return (<><Header /><p role="status" className="px-5 text-lg">{t.results.loading}</p></>);
  const dish = shop && getDish(shop.dishId);
  if (!shop || !dish) return (<><Header /><main className="px-5"><h1>{t.shop.missing}</h1></main></>);
  const saved = savedShops.includes(shop.id);
  const liked = goodShops(history).has(shop.id);

  return (
    <>
      <Header />
      <main className="px-5 pb-6">
        <div className="flex items-start justify-between gap-4">
          <h1>{shop.name}{shop.sample && <SampleTag />}</h1>
          <DishPicture dish={dish} size={96} />
        </div>
        <p className="mt-1 text-lg font-semibold text-jade">{t.shop[shop.named || liked ? "serves" : "mayServe"](dishName(dish, lang))}</p>
        <p className="mb-4 leading-snug">{dishLine(dish, t, lang)}</p>
        {liked && <p className="mb-4 font-semibold leading-snug">{t.ate.here}</p>}
        {!shop.named && !liked && <p className="mb-4 font-semibold leading-snug">{t.shop.unsure(dishName(dish, lang))}</p>}
        <ShopFacts shop={shop} now={now} />
        {shop.address && <p className="mt-0.5 leading-snug text-ink-soft">{shop.address}</p>}
        <button className="mt-2 flex min-h-11 items-center gap-2 font-semibold" aria-pressed={saved} onClick={() => update((s) => ({ savedShops: toggle(s.savedShops, shop.id) }))}>
          <SaveMark on={saved} />
          {saved ? t.shop.saved : t.shop.save}
        </button>

        <h2 className="mt-5">{t.shop.phone}</h2>
        <p>{shop.phone ?? t.shop.noPhone}</p>
        {(shop.mapsUrl || shop.website) && <h2 className="mt-5">{t.shop.menu}</h2>}
        <p className="flex flex-wrap gap-x-5">
          {shop.mapsUrl && <a href={shop.mapsUrl} target="_blank" rel="noreferrer" className="link">{t.shop.menuSee}</a>}
          {shop.website && <a href={shop.website} target="_blank" rel="noreferrer" className="link">{t.shop.website}</a>}
        </p>
        <h2 className="mt-5">{t.shop.hours}</h2>
        {!shop.hours && <p>{t.shop.noHours}</p>}
        {shop.hours && <table className="mt-1 w-full">
          <tbody>
            {shop.hours.map((p, d) => (
              <tr key={d} className={d === now.day ? "font-bold" : ""} aria-current={d === now.day ? "date" : undefined}>
                <th scope="row" className="py-0.5 text-left [font-weight:inherit]">{t.shop.days[d]}</th>
                <td className="text-right tabular-nums">{dayText(p, t)}</td>
              </tr>
            ))}
          </tbody>
        </table>}
        <div className="mt-4"><GoogleCredit shops={[shop]} /></div>
      </main>
      <div className="dock"><ShopActions shop={shop} /></div>
    </>
  );
}
