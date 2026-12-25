"use client";

import { useSyncExternalStore } from "react";
import { update, useReady } from "./store";

/** What Chrome on Android hands us when it can add the icon itself. Not in TypeScript's own list yet. */
interface Offer extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type Phone = "iphone" | "android";

/** Browsers inside other apps can't add an icon, so we don't show steps that won't work there. */
const INSIDE_AN_APP = /FBAN|FBAV|Instagram|MicroMessenger|\bLine\/|; wv\)/;

/** Null for computers, and wherever an icon can't be added. */
export function phoneFor(agent: string, touchPoints: number): Phone | null {
  if (INSIDE_AN_APP.test(agent)) return null;
  if (/Android/.test(agent)) return "android";
  // iPads call themselves Macs, but no Mac has a touch screen.
  const apple = /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && touchPoints > 1);
  return apple && /Safari\//.test(agent) ? "iphone" : null;
}

let offer: Offer | null = null;
const listeners = new Set<() => void>();
const setOffer = (next: Offer | null) => {
  offer = next;
  listeners.forEach((l) => l());
};

if (typeof window !== "undefined") {
  // Comes once, soon after the page loads. Keep it for our own button.
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    setOffer(e as Offer);
  });
  window.addEventListener("appinstalled", () => {
    setOffer(null);
    update(() => ({ iconTipOff: true }));
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

const openedFromIcon = () =>
  window.matchMedia("(display-mode: standalone)").matches || !!(navigator as Navigator & { standalone?: boolean }).standalone;

/** `phone` is null when there's nothing to offer. `add` is only there when the browser can do it in one tap. */
export function useHomeIcon(): { phone: Phone | null; add: (() => void) | null } {
  const ready = useReady();
  const now = useSyncExternalStore(subscribe, () => offer, () => null);
  if (!ready || openedFromIcon()) return { phone: null, add: null };
  const add = async () => {
    // Each offer works once. If they say no, the written steps take its place.
    setOffer(null);
    await now?.prompt();
  };
  return { phone: phoneFor(navigator.userAgent, navigator.maxTouchPoints), add: now && add };
}
