"use client";

import { distanceText, hoursText, priceText, ratingText } from "@/lib/format";
import { useStore, useT } from "@/lib/store";
import type { Restaurant } from "@/lib/types";

export function SampleTag() {
  const t = useT();
  return <span className="ml-2 inline-block rounded bg-marble-deep px-1.5 align-middle text-xs font-semibold leading-5 text-ink">{t.sample}</span>;
}

/** The reasons to go (or not). First whether they can eat there now, then what it's like. */
export function ShopFacts({ shop, now }: { shop: Restaurant; now: { day: number; minute: number } }) {
  const t = useT();
  const { travel, diet } = useStore();
  const halal = shop.halalTagged ? t.shop.halal : diet.halal ? t.shop.halalUnknown : "";
  return (
    <div className="space-y-1 leading-snug text-ink-soft">
      <Facts list={[hoursText(shop, now, t), distanceText(shop, travel, t)]} className="font-semibold text-ink" />
      <Facts list={[priceText(shop, t), ratingText(shop, t)]} />
      {halal && <p className="text-[0.9375rem]">{halal}</p>}
    </div>
  );
}

const Facts = ({ list, className = "" }: { list: string[]; className?: string }) => (
  <ul className={`flex flex-wrap gap-x-5 ${className}`}>{list.filter(Boolean).map((f) => <li key={f}>{f}</li>)}</ul>
);
