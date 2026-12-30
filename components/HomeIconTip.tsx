"use client";

import { useState } from "react";
import { useHomeIcon } from "@/lib/homeIcon";
import { useT } from "@/lib/store";

/** How to keep the app on the phone's home screen. With `onHide` it starts small and can be put away. */
export function HomeIconTip({ onHide }: { onHide?: () => void }) {
  const t = useT().icon;
  const { phone, add } = useHomeIcon();
  const [open, setOpen] = useState(!onHide);
  if (!phone) return null;

  return (
    <section className="mt-3 rounded-2xl bg-white p-4">
      <div className="flex items-center gap-3">
        <img src="/icon-192.png" alt="" width={52} height={52} className="flex-none rounded-xl" />
        <div className="min-w-0">
          <h2>{t.title}</h2>
          <p className="leading-snug text-ink-soft">{t.sub}</p>
        </div>
      </div>
      {open && !add && (
        <ol className="mt-3 list-decimal space-y-1 pl-5 leading-snug">
          {t.steps[phone].map((step) => <li key={step}>{step}</li>)}
        </ol>
      )}
      {open && phone === "iphone" && <p className="mt-3 font-semibold leading-snug">{t.empty}</p>}
      {(add || !open || onHide) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {add ? <button className="chip" onClick={add}>{t.add}</button> : !open && <button className="chip" onClick={() => setOpen(true)}>{t.how}</button>}
          {onHide && <button className="chip" onClick={onHide}>{open && !add ? t.done : t.later}</button>}
        </div>
      )}
    </section>
  );
}
