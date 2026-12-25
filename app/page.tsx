"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Header } from "@/components/Header";
import { AskAte } from "@/components/AskAte";
import { HomeIconTip } from "@/components/HomeIconTip";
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
        <h1 className="mt-3 text-[3.25rem] leading-[0.95]">{t.home.title}</h1>
        <p className="mt-2 flex items-center gap-3 text-lg">
          {place ? t.near(placeName(place, t, lang)) : t.noPlace}
          <Link href="/where" className="link" onClick={() => update(() => ({ whereNext: "back" }))}>
            {place ? t.change : t.setPlace}
          </Link>
        </p>
        <AskAte />
        {iconTip && <HomeIconTip onHide={() => update(() => ({ iconTipOff: true }))} />}
        <div className="mt-4 grid flex-1 grid-rows-2 gap-3">
          <button onClick={pick} className="flex min-h-40 flex-col justify-end overflow-hidden rounded-2xl bg-chilli p-5 text-left text-white active:brightness-90">
            <Dice />
            <span className="big text-[2.125rem] font-extrabold leading-[1.08] tracking-tight">{t.home.pick}</span>
            <span className="mt-2 text-lg">{t.home.pickSub}</span>
          </button>
          <button onClick={choose} className="flex min-h-40 flex-col justify-end overflow-hidden rounded-2xl bg-jade p-5 text-left text-white active:bg-jade-deep">
            <TickSlip />
            <span className="big text-[2.125rem] font-extrabold leading-[1.08] tracking-tight">{t.home.choose}</span>
            <span className="mt-2 text-lg">{t.home.chooseSub}</span>
          </button>
        </div>
        <Link href="/saved" className="btn btn-quiet mt-3">{t.home.saved}</Link>
      </main>
    </>
  );
}

/** A drawing at the top right of a button. It takes the room the words leave, so it shrinks instead of covering them. */
function Art({ box, size, children }: { box: string; size: string; children: ReactNode }) {
  return (
    <span className={`relative mb-auto block flex-1 ${size}`} aria-hidden="true">
      <svg viewBox={box} preserveAspectRatio="xMaxYMin" className="absolute inset-0 h-full w-full">{children}</svg>
    </span>
  );
}

/** One covered dish: you find out when it lands. */
function Dice() {
  return (
    <Art box="0 0 120 90" size="-mr-1 -mt-1 min-h-14 max-h-24">
      <ellipse cx="60" cy="74" rx="56" ry="11" fill="#fff" />
      <ellipse cx="60" cy="72" rx="48" ry="7" fill="#dcebe3" />
      <path d="M18 70a42 42 0 0184 0z" fill="#f8e48a" />
      <path d="M32 62a29 29 0 0118-24" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="60" cy="24" r="6" fill="#12302a" />
    </Art>
  );
}

function TickSlip() {
  return (
    // Hangs from the button's top edge.
    <Art box="0 0 100 100" size="-mt-5 mr-1 min-h-20 max-h-28">
      <g transform="rotate(5 50 40)">
        <path d="M14 -10h70v92l-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5z" fill="#f8e48a" />
        {[14, 34, 54].map((y) => (
          <g key={y}>
            <rect x="23" y={y} width="11" height="11" fill="none" stroke="#6a5410" strokeWidth="2" />
            <path d={`M41 ${y + 10}h33`} stroke="#d9bd4e" strokeWidth="2.5" />
          </g>
        ))}
        <path d="M24 39l5 6 11-16" stroke="#2239a4" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </Art>
  );
}
