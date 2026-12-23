import type { Restaurant } from "@/lib/types";

/**
 * Google asks for this wherever its shop information shows without a map. The logo is its
 * own file, unchanged: 16 to 19px high, straight, with clear space around it. When a shop's
 * details also come from someone else, Google wants words instead: plain weight, 12 to 16px,
 * this grey, on one line, never translated.
 */
export function GoogleCredit({ shops, className = "" }: { shops: Restaurant[]; className?: string }) {
  if (!shops.length || shops[0].sample) return null;
  const others = new Map(shops.flatMap((s) => s.credits).map((c) => [c.name, c.url]));
  if (!others.size) return <img src="/google-maps-logo.svg" alt="Google Maps" width={98} height={18} className={`google-logo ${className}`} />;
  return (
    <p className={`google-credit ${className}`} translate="no">
      Google Maps
      {[...others].map(([name, url]) => <span key={name}>, {url ? <a href={url} target="_blank" rel="noreferrer" className="underline">{name}</a> : name}</span>)}
    </p>
  );
}
