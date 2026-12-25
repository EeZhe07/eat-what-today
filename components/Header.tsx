"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SAMPLE_SHOPS } from "@/lib/config";
import { update, useStore, useT } from "@/lib/store";

export function Header({ home = false }: { home?: boolean }) {
  const router = useRouter();
  const t = useT();
  const { lang } = useStore();
  const back = () => (window.history.length > 1 ? router.back() : router.push("/"));
  return (
    <header className="flex min-h-14 items-center justify-between gap-3 px-3 pt-1 text-sm">
      {home ? (
        <button lang={lang === "en" ? "zh-Hans" : "en"} onClick={() => update(() => ({ lang: lang === "en" ? "zh" : "en" }))} className="min-h-11 px-2 text-base font-bold">
          {t.switchTo}
        </button>
      ) : (
        <button onClick={back} aria-label={t.back} className="grid size-11 place-items-center">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
      {home && (
        <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <img src="/icon-192.png" alt="" width={30} height={30} className="rounded-lg" />
          {t.name}
        </span>
      )}
      {SAMPLE_SHOPS && !home && <span className="text-center text-ink-soft">{t.prototype}</span>}
      <Link href="/settings" aria-label={t.settings} className="grid size-11 place-items-center">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
          <circle cx="16" cy="7" r="2.6" />
          <circle cx="8" cy="17" r="2.6" />
        </svg>
      </Link>
    </header>
  );
}
