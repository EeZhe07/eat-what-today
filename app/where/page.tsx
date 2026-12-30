"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { placeName } from "@/lib/format";
import { AREAS as areas, distanceKm, STATE_NAMES } from "@/lib/geo";
import { findMe, isOld, type NoPlace } from "@/lib/locate";
import { getState, update, useStore, useT, type State } from "@/lib/store";
import { canGo, DRIVE_KM, trainNear } from "@/lib/travel";
import type { Way } from "@/lib/types";

const WAYS: Way[] = ["walk", "train", "drive"];

export default function WherePage() {
  const router = useRouter();
  const t = useT();
  const { place: last, travel, lang, whereNext } = useStore();
  const [opened] = useState(() => Date.now());
  // Where the phone was last time doesn't count as an answer.
  const place = isOld(last, opened) ? null : last;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<NoPlace | null>(null);

  // Any change here makes an earlier "just pick" out of date.
  const set = (change: Partial<State>) => update(() => ({ ...change, pick: null }));

  const locate = useCallback(async () => {
    setBusy(true);
    setProblem(null);
    const wrong = await findMe();
    setBusy(false);
    setProblem(wrong);
    if (!wrong) update(() => ({ pick: null }));
  }, []);

  useEffect(() => {
    // The shop screens send them here with the reason when the phone couldn't say where they are.
    const why = window.location.hash.slice(1);
    if (why === "fail" || why === "far") setProblem(why);
    else if (isOld(getState().place)) void locate();
  }, [locate]);

  const q = text.trim().toLowerCase();
  // Area names first, then the rest of a state they typed.
  const byName = q ? areas.filter((a) => [a.name, a.zh, ...(a.also ?? [])].some((n) => n.toLowerCase().includes(q))) : [];
  const byState = q ? areas.filter((a) => !byName.includes(a) && [a.state, ...(STATE_NAMES[a.state] ?? [])].some((n) => n.toLowerCase().includes(q))) : [];
  const matches = [...byName, ...byState];
  // With no search, the areas closest to where they are, so people outside KL see their own.
  const list = q ? matches : place ? [...areas].sort((a, b) => distanceKm(place, a) - distanceKm(place, b)).slice(0, 6) : areas.slice(0, 6);
  const noTrain = !!place && !trainNear(place);
  const trainOff = !!place && !!travel && !canGo(travel, place);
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
        <p role="status" className="mt-2 font-semibold leading-snug text-chilli">{problem && t.where[problem === "far" ? "gpsFar" : "gpsFail"]}</p>

        <label htmlFor="area" className="mt-4 block font-semibold">{t.where.search}</label>
        <input id="area" className="field mt-2" value={text} autoComplete="off" placeholder={t.where.searchHint} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-2">
          {[...extra, ...list].map((a) => (
            <button key={a.name} className="chip" aria-pressed={place?.label === a.name} onClick={() => { set({ place: { lat: a.lat, lng: a.lng, label: a.name } }); setText(""); setProblem(null); }}>
              {placeName({ label: a.name }, t, lang)}
            </button>
          ))}
        </div>
        {q && !matches.length && <p role="status" className="mt-2 leading-snug">{t.where.noArea(text.trim())}</p>}

        <h2 className="mt-7">{t.where.how}</h2>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {WAYS.map((way) => (
            <button key={way} className="tile px-3 text-center text-base" aria-pressed={travel?.way === way} disabled={way === "train" && noTrain} onClick={() => set({ travel: { way, driveKm: travel?.driveKm ?? 5 } })}>
              {t.where.ways[way]}
            </button>
          ))}
        </div>
        {noTrain && <p role="status" className="mt-3 leading-snug">{t.where.noTrain}</p>}
        {travel && !trainOff && <p className="mt-3 leading-snug">{t.where.wayNotes[travel.way]}</p>}
        {travel?.way === "drive" && (
          <div className="mt-2 flex flex-wrap gap-2">
            {DRIVE_KM.map((km) => (
              <button key={km} className="chip" aria-pressed={travel.driveKm === km} onClick={() => set({ travel: { way: "drive", driveKm: km } })}>{t.where.km(km)}</button>
            ))}
          </div>
        )}
      </main>
      <div className="sticky bottom-0 mt-auto bg-marble px-5 pb-5 pt-3">
        <button className="btn btn-main w-full" disabled={!place || !travel || trainOff} onClick={done}>
          {!place ? t.where.needPlace : !travel || trainOff ? t.where.needWay : t.where.go}
        </button>
      </div>
    </>
  );
}
