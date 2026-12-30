"use client";

import { useState } from "react";
import { getDish } from "@/lib/dishes";
import { dishName } from "@/lib/format";
import { answer, useReady, useStore, useT } from "@/lib/store";
import { visitToAsk } from "@/lib/taste";
import type { Verdict } from "@/lib/types";

/** One quick question about last time, on the home screen. Ignoring it is fine. */
export function AskAte() {
  const ready = useReady();
  const t = useT();
  const { history, lang } = useStore();
  const [now] = useState(() => Date.now());
  const [thanked, setThanked] = useState(false);

  const visit = ready ? visitToAsk(history, now) : null;
  const dish = visit && getDish(visit.dishId);
  if (thanked) return <p role="status" className="mt-3 font-semibold">{t.ate.thanks}</p>;
  if (!visit || !dish) return null;

  const reply = (verdict: Verdict | "skipped") => {
    answer(visit.at, verdict);
    setThanked(verdict !== "skipped");
  };
  return (
    <section className="mt-3 rounded-2xl bg-white p-4">
      <h2>{t.ate.ask(dishName(dish, lang))}</h2>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button className="chip flex-auto whitespace-nowrap px-2.5" onClick={() => reply("good")}>{t.ate.good}</button>
        <button className="chip flex-auto whitespace-nowrap px-2.5" onClick={() => reply("bad")}>{t.ate.bad}</button>
        <button className="chip flex-auto whitespace-nowrap px-2.5" onClick={() => reply("skipped")}>{t.ate.skipped}</button>
      </div>
    </section>
  );
}
