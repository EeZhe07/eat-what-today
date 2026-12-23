"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { getDish } from "@/lib/dishes";
import { dishName } from "@/lib/format";
import { PHOTOS } from "@/lib/photos";
import { useStore, useT } from "@/lib/store";

/** Google asks every app that shows its shops to link to the first two, and to its review rules when it shows ratings. */
const MAPS_TERMS = "https://maps.google.com/help/terms_maps/";
const GOOGLE_PRIVACY = "https://policies.google.com/privacy";
const REVIEW_RULES = "https://support.google.com/contributionpolicy/answer/7422880";

export default function TermsPage() {
  const t = useT().legal;
  const { lang } = useStore();
  const photos = Object.entries(PHOTOS);
  return (
    <>
      <Header />
      <main className="px-5 pb-8">
        <h1>{t.title}</h1>
        <p className="mt-1 text-lg leading-snug text-ink-soft">{t.short}</p>
        <Part title={t.phone} text={t.phoneText} />
        <Part title={t.sent} text={t.sentText} />
        <Part title={t.location} text={t.locationText} />
        <Part title={t.google} text={t.googleText}>
          <Out href={MAPS_TERMS}>{t.mapsTerms}</Out>
          <Out href={GOOGLE_PRIVACY}>{t.googlePrivacy}</Out>
          <Out href={REVIEW_RULES}>{t.reviewRules}</Out>
        </Part>
        <Part title={t.food} text={t.foodText} />
        <Part title={t.questions} text={t.questionsText} />
        {photos.length > 0 && (
          <Part title={t.photos} text={t.photosText}>
            <ul className="space-y-2">
              {photos.map(([id, p]) => (
                <li key={id} className="leading-snug">
                  {dishName(getDish(id)!, lang)}{": "}
                  <a href={p.source} target="_blank" rel="noreferrer" className="underline">{p.title}</a>, {p.by},{" "}
                  <a href={p.licenceUrl} target="_blank" rel="noreferrer" className="underline">{p.licence}</a>
                </li>
              ))}
            </ul>
          </Part>
        )}
        <p className="mt-7 text-[0.9375rem] text-ink-soft">{t.updated}</p>
      </main>
    </>
  );
}

function Part({ title, text, children }: { title: string; text: string[]; children?: ReactNode }) {
  return (
    <section className="mt-6">
      <h2>{title}</h2>
      {text.map((p) => <p key={p} className="mt-1.5 leading-snug">{p}</p>)}
      {children && <div className="mt-1 flex flex-col items-start">{children}</div>}
    </section>
  );
}

const Out = ({ href, children }: { href: string; children: string }) => <a href={href} target="_blank" rel="noreferrer" className="link">{children}</a>;
