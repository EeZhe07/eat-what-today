"use client";

import { distanceText, hoursText, priceText, ratingText } from "@/lib/format";
import { useStore, useT } from "@/lib/store";
import type { Restaurant } from "@/lib/types";

export function SampleTag() {
  const t = useT();
  return <span className="ml-2 inline-block rounded bg-marble-deep px-1.5 align-middle text-xs font-semibold leading-5 text-ink">{t.sample}</span>;
}

/** The reasons to go (or not), one short line each. */
export function ShopFacts({ shop, now }: { shop: Restaurant; now: { day: number; minute: number } }) {
  const t = useT();
  const { travel, diet } = useStore();
  const facts = [
    ratingText(shop, t),
    hoursText(shop, now, t),
    distanceText(shop, travel, t),
    priceText(shop, t),
  ];
  if (shop.halalTagged) facts.push(t.shop.halal);
  else if (diet.halal) facts.push(t.shop.halalUnknown);
  return (
    <ul className="space-y-0.5 leading-snug text-ink-soft">
      {facts.filter(Boolean).map((f, i) => (
        <li key={f} className={i === 0 ? "font-semibold text-ink" : ""}>{f}</li>
      ))}
    </ul>
  );
}
