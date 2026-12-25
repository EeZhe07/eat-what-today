"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Header } from "@/components/Header";
import { OrderChit } from "@/components/OrderChit";
import { ANY_BUDGET } from "@/lib/matchDishes";
import { updateOrder, useStore, useT } from "@/lib/store";
import type { Cuisine } from "@/lib/types";

const OPTIONS: (Cuisine | "any")[] = ["chinese", "malay", "indian", "western", "japanese", "korean", "thai", "vietnamese", "any"];

export default function CuisinePage() {
  const router = useRouter();
  const t = useT();
  const { order } = useStore();
  const [text, setText] = useState("");

  const choose = (cuisine: Cuisine | "any") => {
    updateOrder({ cuisine, typed: "", dishes: [], seen: [] });
    router.push("/choose/budget");
  };
  const find = () => {
    updateOrder({ cuisine: "any", typed: text.trim(), budget: ANY_BUDGET, want: [], avoid: [], dishes: [], seen: [] });
    router.push("/choose/dishes");
  };

  return (
    <>
      <Header />
      <main className="px-5">
        <h1>{t.cuisine.title}</h1>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {OPTIONS.map((c) => (
            <button key={c} className={`tile ${c === "any" ? "col-span-2" : ""}`} aria-pressed={order.cuisine === c && !order.typed} onClick={() => choose(c)}>
              {t.cuisine.names[c]}
            </button>
          ))}
        </div>
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (text.trim()) find(); }}>
          <label htmlFor="typed" className="font-semibold">{t.cuisine.type}</label>
          <div className="mt-2 flex gap-2">
            <input id="typed" className="field" value={text} maxLength={40} autoComplete="off" placeholder={t.cuisine.typeHint} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-quiet flex-none" disabled={!text.trim()}>{t.cuisine.go}</button>
          </div>
        </form>
      </main>
      <OrderChit />
    </>
  );
}
