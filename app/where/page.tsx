"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Header } from "@/components/Header";
import areas from "@/data/areas.json";
import { placeName } from "@/lib/format";
import { distanceKm, KL, KLANG_VALLEY_KM } from "@/lib/geo";
import { update, useStore, useT, type State } from "@/lib/store";
import { DRIVE_KM } from "@/lib/travel";
import type { Way } from "@/lib/types";

const WAYS: Way[] = ["walk", "train", "drive"];

export default function WherePage() {
  const router = useRouter();
  const t = useT();
  const { place, travel, lang, whereNext } = useStore();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  // Any change here makes an earlier "just pick" out of date.
  const set = (change: Partial<State>) => update(() => ({ ...change, pick: null }));

  const locate = () => {
    if (!navigator.geolocation) return setProblem(t.where.gpsFail);
    setBusy(true);
    setProblem("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        const here = { lat: coords.latitude, lng: coords.longitude };
        if (distanceKm(here, KL) > KLANG_VALLEY_KM) return setProblem(t.where.gpsFar);
        set({ place: { ...here, label: "gps", gps: true } });
      },
      () => {
        setBusy(false);
        setProblem(t.where.gpsFail);
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const q = text.trim().toLowerCase();
  const matches = areas.filter((a) => a.name.toLowerCase().includes(q) || a.zh.includes(q));
  const list = q ? matches : areas.slice(0, 6);
  const extra = place && !place.gps && !list.some((a) => a.name === place.label) ? areas.filter((a) => a.name === place.label) : [];

  const done = () => {
    if (whereNext !== "back") router.replace(whereNext);
    else if (window.history.length > 1) router.back();
    else router.push("/");
  };

  return (
    <>
      <Header />
      <main className="px-5 pb-6">
        <h1>{t.where.title}</h1>
        <button className={`btn mt-5 w-full ${place?.gps ? "btn-main" : "btn-quiet"}`} aria-pressed={!!place?.gps} onClick={locate} disabled={busy}>
          {busy ? t.where.gpsBusy : t.where.gps}
        </button>
        <p className="mt-2 text-[0.9375rem] leading-snug text-ink-soft">{t.where.gpsNote} <Link href="/terms" className="font-semibold text-ink underline underline-offset-4">{t.legal.title}</Link></p>
        <p role="status" className="mt-2 font-semibold leading-snug text-chilli">{problem}</p>

        <label htmlFor="area" className="mt-4 block font-semibold">{t.where.search}</label>
        <input id="area" className="field mt-2" value={text} autoComplete="off" placeholder={t.where.searchHint} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-2">
          {[...extra, ...list].map((a) => (
            <button key={a.name} className="chip" aria-pressed={place?.label === a.name} onClick={() => { set({ place: { lat: a.lat, lng: a.lng, label: a.name } }); setText(""); setProblem(""); }}>
              {placeName({ label: a.name }, t, lang)}
            </button>
          ))}
        </div>
        {q && !matches.length && <p role="status" className="mt-2 leading-snug">{t.where.noArea(text.trim())}</p>}

        <h2 className="mt-7">{t.where.how}</h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {WAYS.map((way) => (
            <button key={way} className="tile px-3 text-center text-base" aria-pressed={travel?.way === way} onClick={() => set({ travel: { way, driveKm: travel?.driveKm ?? 5 } })}>
              {t.where.ways[way]}
            </button>
          ))}
        </div>
        {travel && <p className="mt-3 leading-snug">{t.where.wayNotes[travel.way]}</p>}
        {travel?.way === "drive" && (
          <div className="mt-2 flex flex-wrap gap-2">
            {DRIVE_KM.map((km) => (
              <button key={km} className="chip" aria-pressed={travel.driveKm === km} onClick={() => set({ travel: { way: "drive", driveKm: km } })}>{t.where.km(km)}</button>
            ))}
          </div>
        )}
      </main>
      <div className="sticky bottom-0 mt-auto bg-marble px-5 pb-5 pt-3">
        <button className="btn btn-main w-full" disabled={!place || !travel} onClick={done}>
          {!place ? t.where.needPlace : !travel ? t.where.needWay : t.where.go}
        </button>
      </div>
    </>
  );
}
