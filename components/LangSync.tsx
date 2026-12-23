"use client";

import { useEffect } from "react";
import { useStore, useT } from "@/lib/store";

/** Tells the browser and screen readers which language the page is in. */
export function LangSync() {
  const { lang } = useStore();
  const t = useT();
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
    document.title = t.name;
  }, [lang, t]);
  return null;
}
