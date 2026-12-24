"use client";

import Link from "next/link";
import { Header } from "@/components/Header";
import { HomeIconTip } from "@/components/HomeIconTip";
import { Toggle } from "@/components/Toggle";
import { HALAL_SWITCH } from "@/lib/config";
import { getDish } from "@/lib/dishes";
import { dishName, travelText } from "@/lib/format";
import { dietProblem } from "@/lib/matchDishes";
import { toggle, update, useReady, useStore, useT } from "@/lib/store";
import type { Allergy, Diet, Lang } from "@/lib/types";

const ALLERGIES: Allergy[] = ["peanut", "seafood", "egg", "dairy", "gluten", "soy"];
const LANGS: [Lang, string][] = [["en", "English"], ["zh", "中文"]];

export default function SettingsPage() {
  const ready = useReady();
  const t = useT();
  const { diet, place, travel, history, lang } = useStore();
  if (!ready) return <Header />;

  // A new rule also applies to anything already ticked or picked.
  const set = (change: Partial<Diet>) =>
    update((s) => {
      const next = { ...s.diet, ...change };
      const dishes = s.order.dishes.filter((id) => { const d = getDish(id); return d && !dietProblem(d, next); });
      return { diet: next, pick: null, order: { ...s.order, dishes } };
    });
  const eaten = history
    .filter((v) => v.verdict)
    .slice(0, 12)
    .flatMap((v) => { const d = getDish(v.dishId); return d ? `${v.verdict === "good" ? "👍" : "👎"} ${dishName(d, lang)}` : []; });

  return (
    <>
      <Header />
      <main className="px-5 pb-8">
        <h1>{t.set.title}</h1>
        <p className="mt-1 text-lg text-ink-soft">{t.set.sub}</p>
        <h2 className="mt-5">{t.language}</h2>
        <div className="mt-2 flex gap-2">
          {LANGS.map(([id, label]) => (
            <button key={id} lang={id === "zh" ? "zh-Hans" : "en"} className="chip" aria-pressed={lang === id} onClick={() => update(() => ({ lang: id }))}>{label}</button>
          ))}
        </div>
        <div className="mt-4 divide-y divide-marble-deep">
          <Toggle on={diet.noPork} onChange={(noPork) => set({ noPork })} label={t.set.noPork} />
          <Toggle on={diet.vegetarian} onChange={(vegetarian) => set({ vegetarian })} label={t.set.vegetarian} />
          {HALAL_SWITCH && <Toggle on={diet.halal} onChange={(halal) => set({ halal })} label={t.set.halal} sub={t.set.halalSub} />}
        </div>
        <h2 className="mt-6">{t.set.allergies}</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {ALLERGIES.map((a) => (
            <button key={a} className="chip" aria-pressed={diet.allergies.includes(a)} onClick={() => set({ allergies: toggle(diet.allergies, a) })}>{t.set.allergyNames[a]}</button>
          ))}
        </div>
        <p className="mt-2 text-[0.9375rem] leading-snug text-ink-soft">{t.dishes.allergy}</p>

        <h2 className="mt-7">{t.set.place}</h2>
        <p className="leading-snug">{place && travel ? travelText(travel, place, t, lang) : t.noPlace}</p>
        <p className="flex flex-wrap gap-x-5">
          <Link href="/where" className="link" onClick={() => update(() => ({ whereNext: "back" }))}>{place && travel ? t.change : t.setPlace}</Link>
          {place && <button className="link" onClick={() => update(() => ({ place: null, pick: null }))}>{t.set.forgetPlace}</button>}
        </p>

        <h2 className="mt-5">{t.set.history}</h2>
        <p className="leading-snug">{eaten.length ? eaten.join(t.comma) : t.set.historyNone}</p>
        <p className="mt-1 text-[0.9375rem] leading-snug text-ink-soft">{t.set.historySub}</p>
        {history.length > 0 && <button className="link" onClick={() => update(() => ({ history: [] }))}>{t.set.forget}</button>}

        <div className="mt-7"><HomeIconTip /></div>

        <h2 className="mt-7">{t.set.sources}</h2>
        <p className="text-[0.9375rem] leading-snug text-ink-soft">{t.set.sourcesNote}</p>
        <Link href="/terms" className="link">{t.legal.title}</Link>
      </main>
    </>
  );
}
