import type { Restaurant } from "@/lib/types";

/**
 * Google asks for this wherever its shop information shows without a map. Its rules also
 * cover the look: plain weight, 12 to 16px, this grey, on one line, never translated.
 */
export function GoogleCredit({ shops }: { shops: Restaurant[] }) {
  if (!shops.length || shops[0].sample) return null;
  const others = new Map(shops.flatMap((s) => s.credits).map((c) => [c.name, c.url]));
  return (
    <p className="google-credit" translate="no">
      Google Maps
      {[...others].map(([name, url]) => <span key={name}>, {url ? <a href={url} target="_blank" rel="noreferrer" className="underline">{name}</a> : name}</span>)}
    </p>
  );
}
