"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Header } from "@/components/Header";
import { OrderChit } from "@/components/OrderChit";
import { getDish } from "@/lib/dishes";
import { avoidText, dishName } from "@/lib/format";
import { findByText } from "@/lib/matchDishes";
import { recentDishes, toggle, updateOrder, useStore, useT } from "@/lib/store";
import type { Avoid, Flavour } from "@/lib/types";

const WANTS: Flavour[] = ["spicy", "sour", "sweet", "light", "soupy", "rich"];
const AVOIDS: Avoid[] = ["rice", "noodles", "spicy", "soupy", "seafood", "beef", "rich"];

export default function CravingPage() {
  const router = useRouter();
  const state = useStore();
  const { order, lang } = state;
  const t = useT();
  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState("");

  const justHad = [...new Set(recentDishes(state))].filter((id) => getDish(id)).slice(0, 2).map((id) => `dish:${id}` as Avoid);
  const typedOut = order.avoid.filter((a) => a.startsWith("dish:") && !justHad.includes(a));
  const empty = !order.want.length && !order.avoid.length;
  const needOne = order.cuisine === "any" && empty;

  // Wanting and ruling out the same flavour makes no sense, so the last tap wins.
  const want = (f: Flavour) =>
    updateOrder((o) => ({ want: toggle(o.want, f), avoid: o.avoid.filter((a) => a !== f), dishes: [], seen: [] }));
  const avoid = (a: Avoid) =>
    updateOrder((o) => ({ avoid: toggle(o.avoid, a), want: o.want.filter((w) => w !== a), dishes: [], seen: [] }));

  const addTyped = () => {
    const found = findByText(text).map((d) => `dish:${d.id}` as Avoid);
    if (!found.length) return setUnknown(text.trim());
    updateOrder((o) => ({ avoid: [...new Set([...o.avoid, ...found])], dishes: [], seen: [] }));
    setText("");
    setUnknown("");
  };

  return (
    <>
      <Header />
      <main className="px-5">
        <h1>{t.craving.title}</h1>
        <h2 className="mt-5">{t.craving.want}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {WANTS.map((f) => (
            <button key={f} className="chip" aria-pressed={order.want.includes(f)} onClick={() => want(f)}>{t.craving.flavours[f]}</button>
          ))}
        </div>
        <h2 className="mt-6">{t.craving.avoid}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {justHad.map((a) => (
            <button key={a} className="chip chip-no" aria-pressed={order.avoid.includes(a)} onClick={() => avoid(a)}>
              {t.craving.justHad(dishName(getDish(a.slice(5))!, lang))}
            </button>
          ))}
          {[...AVOIDS, ...typedOut].map((a) => (
            <button key={a} className="chip chip-no" aria-pressed={order.avoid.includes(a)} onClick={() => avoid(a)}>{avoidText(a, t, lang)}</button>
          ))}
        </div>
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (text.trim()) addTyped(); }}>
          <label htmlFor="avoid" className="font-semibold">{t.craving.avoidOther}</label>
          <div className="mt-2 flex gap-2">
            <input id="avoid" className="field" value={text} maxLength={40} autoComplete="off" placeholder={t.craving.avoidHint} onChange={(e) => { setText(e.target.value); setUnknown(""); }} />
            <button className="btn btn-quiet flex-none" disabled={!text.trim()}>{t.craving.avoidAdd}</button>
          </div>
          <p role="status" className="mt-2 font-semibold text-chilli">{unknown && t.craving.avoidUnknown(unknown)}</p>
        </form>
      </main>
      <OrderChit fresh={["budget"]}>
        {needOne && <p className="mb-3 font-semibold leading-snug">{t.craving.need}</p>}
        <button className="btn btn-main w-full" disabled={needOne} onClick={() => router.push("/choose/dishes")}>
          {empty && !needOne ? t.craving.skip : t.craving.next}
        </button>
      </OrderChit>
    </>
  );
}
