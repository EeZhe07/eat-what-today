"use client";

import type { ReactNode } from "react";
import { getDish } from "@/lib/dishes";
import { avoidText, budgetText, dishName, foodText, listText } from "@/lib/format";
import { useStore, useT } from "@/lib/store";

export interface SlipLine {
  label: string;
  value: string;
  /** Seconds before this line is written. Leave out for lines already there. */
  writeAt?: number;
  half?: boolean;
  wrap?: boolean;
}

export function Slip({ lines, children, foot, className = "" }: { lines: SlipLine[]; children?: ReactNode; foot?: ReactNode; className?: string }) {
  return (
    <div className={`slip ${className}`}>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {lines.map((l) => (
          <div key={l.label} className={`slip-row ${l.half ? "flex-1 basis-[40%]" : "basis-full"}`}>
            <span className="slip-label">{l.label}</span>
            {l.value && (
              <span
                key={l.value}
                className={`pen min-w-0 ${l.wrap ? "" : "truncate"} ${l.writeAt === undefined ? "" : "pen-write"}`}
                style={l.writeAt ? { animationDelay: `${l.writeAt}s` } : undefined}
              >
                {l.value}
              </span>
            )}
          </div>
        ))}
        {foot}
      </div>
      {children}
    </div>
  );
}

type Field = "food" | "budget" | "want" | "avoid" | "dish";

/** The slip at the bottom of the question screens. It fills in as you answer. */
export function OrderChit({ fresh = [], children }: { fresh?: Field[]; children?: ReactNode }) {
  const { order, lang } = useStore();
  const t = useT();
  const write = (f: Field) => (fresh.includes(f) ? 0 : undefined);
  const lines: SlipLine[] = [
    { label: t.chit.food, value: foodText(order, t), writeAt: write("food"), half: true },
    { label: t.chit.budget, value: order.budget ? budgetText(order.budget, t) : "", writeAt: write("budget"), half: true },
  ];
  const both = order.want.length > 0 && order.avoid.length > 0;
  if (order.want.length)
    lines.push({ label: t.chit.want, value: listText(order.want.map((w) => t.craving.flavours[w]), t), writeAt: write("want"), half: both });
  if (order.avoid.length)
    lines.push({ label: t.chit.avoid, value: listText(order.avoid.map((a) => avoidText(a, t, lang)), t), writeAt: write("avoid"), half: both });
  if (order.dishes.length)
    lines.push({ label: t.chit.dish, value: order.dishes.flatMap((id) => { const d = getDish(id); return d ? dishName(d, lang) : []; }).join(t.comma), writeAt: write("dish"), wrap: true });

  return (
    <div className="slip-dock sticky bottom-0 z-20 mt-auto pt-6">
      <Slip lines={lines} className="pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children && <div className="mt-4">{children}</div>}
      </Slip>
    </div>
  );
}
