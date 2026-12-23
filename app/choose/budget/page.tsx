"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Header } from "@/components/Header";
import { OrderChit } from "@/components/OrderChit";
import { BUDGETS } from "@/lib/matchDishes";
import { update, useStore, useT } from "@/lib/store";
import type { Budget } from "@/lib/types";

export default function BudgetPage() {
  const router = useRouter();
  const t = useT();
  const { order } = useStore();
  const [own, setOwn] = useState("");
  const amount = Number(own);
  const valid = Number.isInteger(amount) && amount >= 3 && amount <= 2000;

  const choose = (budget: Budget) => {
    update((s) => ({ lastBudget: budget, order: { ...s.order, budget, dishes: [], seen: [] } }));
    router.push("/choose/craving");
  };

  return (
    <>
      <Header />
      <main className="px-5">
        <h1>{t.budget.title}</h1>
        <p className="mt-1 text-lg text-ink-soft">{t.budget.sub}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {BUDGETS.map((b) => (
            <button key={b.id} className="tile" aria-pressed={order.budget?.id === b.id} onClick={() => choose(b)}>
              {t.budget.names[b.id as keyof typeof t.budget.names]}
            </button>
          ))}
        </div>
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (valid) choose({ id: "custom", min: 0, max: amount }); }}>
          <label htmlFor="own" className="font-semibold">{t.budget.own}</label>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-lg font-bold">RM</span>
            <input id="own" className="field" inputMode="numeric" value={own} maxLength={4} autoComplete="off" onChange={(e) => setOwn(e.target.value.replace(/\D/g, ""))} />
            <button className="btn btn-quiet flex-none" disabled={!valid}>{t.budget.ownGo}</button>
          </div>
        </form>
      </main>
      <OrderChit fresh={["food"]} />
    </>
  );
}
