"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Header } from "@/components/Header";
import { AskAte } from "@/components/AskAte";
import { HomeIconTip } from "@/components/HomeIconTip";
import { PeekingDish } from "@/components/PeekingDish";
import { SaveMark } from "@/components/SaveMark";
import { placeName } from "@/lib/format";
import { EMPTY_ORDER, update, useStore, useT } from "@/lib/store";
import { visitToAsk } from "@/lib/taste";

export default function Home() {
  const router = useRouter();
  const t = useT();
  const { place, travel, lang, history, iconTipOff } = useStore();
  const [now] = useState(() => Date.now());
  // Only once they've used the app, and never on top of "Did you eat it?"
  const iconTip = !iconTipOff && history.length > 0 && !visitToAsk(history, now);

  const pick = () => {
    update(() => ({ pick: null, whereNext: "/pick" }));
    router.push(place && travel ? "/pick" : "/where");
  };
  const choose = () => {
    update(() => ({ order: { ...EMPTY_ORDER, seed: Date.now() % 1e6 } }));
    router.push("/choose/cuisine");
  };

  return (
    <>
      <Header home />
      <main className="flex flex-1 flex-col px-5 pb-5">
        <h1 className="mt-3 text-[clamp(2.5rem,12.2vw,3.25rem)] leading-[0.95]">{t.home.title}</h1>
        <p className="mt-2 flex items-center gap-3 text-lg">
          {place ? t.near(placeName(place, t, lang)) : t.noPlace}
          <Link href="/where" className="link" onClick={() => update(() => ({ whereNext: "back" }))}>
            {place ? t.change : t.setPlace}
          </Link>
        </p>
        <AskAte />
        {iconTip && <HomeIconTip onHide={() => update(() => ({ iconTipOff: true }))} />}
        <div className="mt-4 flex flex-1 flex-col gap-4">
          <button onClick={pick} className="press flex min-h-56 flex-[2.1] flex-col overflow-hidden rounded-3xl bg-chilli p-5 text-left text-white [--edge:var(--color-chilli-deep)]">
            {/* The dish takes the room the words leave, so it shrinks instead of covering them. */}
            <span className="relative mb-3 block w-full flex-1">
              <PeekingDish className="absolute inset-0 h-full w-full" />
            </span>
            <span className="big text-[2.125rem] font-extrabold leading-[1.08] tracking-tight">{t.home.pick}</span>
            <span className="mt-1.5 text-lg leading-snug">{t.home.pickSub}</span>
          </button>
          <button onClick={choose} className="press flex min-h-30 flex-1 items-stretch justify-between gap-3 overflow-hidden rounded-3xl bg-jade px-5 text-left text-white [--edge:var(--color-jade-deep)]">
            <span className="flex flex-col justify-end py-5">
              <span className="big text-[1.625rem] font-extrabold leading-[1.08] tracking-tight">{t.home.choose}</span>
              <span className="mt-1.5 text-balance leading-snug">{t.home.chooseSub}</span>
            </span>
            <TickSlip />
          </button>
        </div>
        <Link href="/saved" className="btn btn-quiet mt-4"><SaveMark on={false} />{t.home.saved}</Link>
      </main>
    </>
  );
}

/** Hangs from the button's top edge, like an order on a rail. */
function TickSlip() {
  return (
    <svg viewBox="0 0 92 104" aria-hidden="true" className="h-24 w-[5.3rem] flex-none">
      <g transform="rotate(4 46 0)">
        <path d="M11 -10h70v106l-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5z" fill="#f8e48a" />
        {[18, 40, 62].map((y) => (
          <g key={y}>
            <rect x="20" y={y} width="12" height="12" fill="#fff" stroke="#6a5410" strokeWidth="2" />
            <path d={`M40 ${y + 10}h32`} stroke="#d9bd4e" strokeWidth="2.5" />
          </g>
        ))}
        <path d="M21 45l5 6 11-17" stroke="#2239a4" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  );
}
