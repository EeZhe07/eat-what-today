"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/Header";
import { useT } from "@/lib/store";

/** Google asks every app that shows its shops to link to the first two, and to its review rules when it shows ratings. */
const MAPS_TERMS = "https://maps.google.com/help/terms_maps/";
const GOOGLE_PRIVACY = "https://policies.google.com/privacy";
const REVIEW_RULES = "https://support.google.com/contributionpolicy/answer/7422880";

export default function TermsPage() {
  const t = useT().legal;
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
