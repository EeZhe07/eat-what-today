"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { DishPicture } from "@/components/DishPicture";
import { Header } from "@/components/Header";
import { OrderChit } from "@/components/OrderChit";
import { SaveMark } from "@/components/SaveMark";
import { customDish, getDish } from "@/lib/dishes";
import { blockedText, dishLine, dishName, dishOtherName, likedText } from "@/lib/format";
import { ANY_BUDGET, dietProblem, findByText, LIST_SIZE, matchDishes, type DishMatch } from "@/lib/matchDishes";
import { seeded } from "@/lib/random";
import { recentDishes, toggle, update, updateOrder, useReady, useStore, useT, type State } from "@/lib/store";
import { tasteScore } from "@/lib/taste";
import { klNow, mealFor } from "@/lib/time";
import type { Dish } from "@/lib/types";

const MAX_TICKS = 3;

function suggest(s: State): { list: DishMatch[]; blocked: Dish[]; repeated: boolean } {
  const { order, diet } = s;
  if (order.typed) {
    const found = findByText(order.typed);
    const ok = found.filter((d) => !dietProblem(d, diet)).slice(0, LIST_SIZE);
    const blocked = found.filter((d) => dietProblem(d, diet));
    const list = (found.length ? ok : [customDish(order.typed)]).map((dish) => ({ dish, score: 0 }));
    return { list, blocked, repeated: false };
  }
  const run = (skip: string[]) =>
    matchDishes({
      cuisine: order.cuisine ?? "any",
      budget: order.budget ?? ANY_BUDGET,
      want: order.want,
      avoid: order.avoid,
      diet,
      meal: mealFor(klNow().minute),
      recent: recentDishes(s),
      taste: tasteScore(s.history),
      skip,
      random: seeded(`list${order.seed}`),
    });
  const list = run(order.seen);
  // Nothing new left inside the budget: go round again rather than drift off budget.
  if (order.seen.length && !list.some((m) => !m.offBudget)) return { list: run([]), blocked: [], repeated: true };
  return { list, blocked: [], repeated: false };
}

export default function DishesPage() {
  const router = useRouter();
  const ready = useReady();
  const state = useStore();
  const { order, diet, savedDishes, lang } = state;
  const t = useT();

  // Ticking a dish must not reshuffle the list, so it only depends on the answers.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { list, blocked, repeated } = useMemo(() => suggest(state), [ready, order.seed, order.typed, diet]);
  const pinned = order.dishes
    .filter((id) => !list.some((m) => m.dish.id === id))
    .flatMap((id): DishMatch[] => { const dish = getDish(id); return dish ? [{ dish, score: 0 }] : []; });
  const shown = [...pinned, ...list];
  const asked = !!order.typed || (order.cuisine ?? "any") !== "any";

  if (!ready) return <Header />;

  const tick = (id: string) =>
    updateOrder((o) => (!o.dishes.includes(id) && o.dishes.length >= MAX_TICKS ? {} : { dishes: toggle(o.dishes, id) }));
  const others = () => {
    const ids = shown.map((m) => m.dish.id);
    updateOrder({ seed: order.seed + 1, seen: repeated ? ids : [...new Set([...order.seen, ...ids])] });
    window.scrollTo({ top: 0 });
  };
  const next = () => {
    update(() => ({ whereNext: "/results" }));
    router.push(state.place && state.travel ? "/results" : "/where");
  };

  return (
    <>
      <Header />
      <main className="px-5">
        <h1>{order.typed ? t.dishes.typedTitle(order.typed) : t.dishes.title}</h1>
        {shown.length > 1 && <p className="mt-1 text-lg text-ink-soft">{t.dishes.sub}</p>}
        {blocked.map((d) => (
          <p key={d.id} className="mt-3 font-semibold leading-snug">{blockedText(d, dietProblem(d, diet)!, t, lang)}</p>
        ))}
        {repeated && <p role="status" className="mt-3 font-semibold leading-snug">{t.dishes.allSeen}</p>}

        {!shown.length && (
          <div className="mt-5">
            {!blocked.length && (
              <>
                <h2>{t.dishes.none}</h2>
                <p className="mt-1 leading-snug text-ink-soft">{t.dishes.noneFix}</p>
              </>
            )}
            <div className="mt-5 grid gap-3">
              {!order.typed && <Link href="/choose/craving" className="btn btn-quiet">{t.dishes.editCraving}</Link>}
              <Link href="/choose/cuisine" className="btn btn-quiet">{t.dishes.restart}</Link>
            </div>
          </div>
        )}

        <ul className="mt-4">
          {shown.map(({ dish, offBudget }) => {
            const on = order.dishes.includes(dish.id);
            const full = !on && order.dishes.length >= MAX_TICKS;
            const saved = savedDishes.includes(dish.id);
            const name = dishName(dish, lang);
            const other = dishOtherName(dish, lang);
            const why = likedText(state.history, dish, t, lang, asked || !!offBudget);
            return (
              <li key={dish.id} className={`relative -mx-2.5 border-b px-2.5 py-3.5 ${on ? "rounded-2xl border-transparent bg-white" : "border-marble-deep"}`}>
                <button className="absolute inset-0" role="checkbox" aria-checked={on} aria-label={name} disabled={full} onClick={() => tick(dish.id)} />
                <div className={`pointer-events-none flex gap-3 ${full ? "opacity-55" : ""}`}>
                  <DishPicture dish={dish} size={88} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl leading-tight">
                      {name} {other && <span lang={lang === "zh" ? "en" : "zh-Hans"} className="inline-block text-base font-medium text-ink-soft">{other}</span>}
                    </h2>
                    <p className="mt-0.5 leading-snug">{dishLine(dish, t, lang)}</p>
                    {why && <p className="mt-0.5 font-semibold leading-snug">{why}</p>}
                    <p className="mt-1 flex min-h-8 items-center justify-between gap-2 text-[0.9375rem] text-ink-soft">
                      <span>
                        {!dish.custom && t.dishes.usually(...dish.price)}
                        {offBudget && <strong className="block text-ink">{t.dishes[offBudget]}</strong>}
                      </span>
                      <button
                        className="pointer-events-auto relative -my-2 flex min-h-11 items-center gap-1.5 px-2 font-semibold text-ink"
                        aria-pressed={saved}
                        aria-label={`${saved ? t.dishes.saved : t.dishes.save} ${name}`}
                        onClick={() => update((s) => ({ savedDishes: toggle(s.savedDishes, dish.id) }))}
                      >
                        <SaveMark on={saved} />
                        {saved ? t.dishes.saved : t.dishes.save}
                      </button>
                    </p>
                  </div>
                  <TickBox on={on} />
                </div>
              </li>
            );
          })}
        </ul>
        {!order.typed && shown.length > 0 && <button className="btn btn-quiet mt-4 w-full" onClick={others}>{t.dishes.others}</button>}
        {diet.allergies.length > 0 && <p className="mt-4 text-[0.9375rem] leading-snug text-ink-soft">{t.dishes.allergy}</p>}
      </main>
      <OrderChit fresh={["want", "avoid", "dish"]}>
        {shown.length > 0 && (
          <button className="btn btn-main w-full" disabled={!order.dishes.length} onClick={next}>{t.dishes.next(order.dishes.length)}</button>
        )}
      </OrderChit>
    </>
  );
}

/** Like the boxes on a dim sum order sheet, ticked with a pen. */
function TickBox({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 34 34" className="size-9 flex-none overflow-visible" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="24" height="24" fill="#fff" stroke="#47625a" strokeWidth="2" />
      {on && <path d="M8 18c2 2 4 5 6 8 4-9 9-17 18-24" stroke="#2239a4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
