import type { Dish } from "@/lib/types";

const GOLD = "#e0a53a";
const BROWN = "#8a4b24";
const LEAF = "#3f8a4d";
const CHILLI = "#c5271d";

interface RiceLook {
  rice?: string;
  /** Sauce or vegetables along the front. */
  side: string;
  /** Meat or fish on top. Leave out for an egg, use null for neither. */
  top?: string | null;
  leaf?: boolean;
}

const RICE: Record<string, RiceLook> = {
  "chicken-rice": { side: LEAF, top: "#e8c58a" },
  "claypot-chicken-rice": { rice: "#e3c492", side: BROWN, top: "#a85a2a" },
  "veg-mixed-rice": { side: LEAF, top: "#e08a3c" },
  "dai-chow": { side: LEAF, top: BROWN },
  "nasi-lemak": { side: CHILLI },
  "nasi-kerabu": { rice: "#8fb4dc", side: LEAF, top: "#c98a3c" },
  "banana-leaf-rice": { side: GOLD, top: null, leaf: true },
  "nasi-kandar": { rice: "#f0cf8a", side: "#a8481f", top: BROWN },
  "katsu-curry": { side: "#8f5a22", top: "#d29136" },
  bibimbap: { side: CHILLI },
  "green-curry": { side: "#8fb95c", top: "#e8d9b4" },
  "basil-chicken-rice": { side: LEAF },
  "mixed-rice": { side: LEAF, top: "#a85a2a" },
  "char-siu-rice": { side: LEAF, top: "#b23a22" },
  "duck-rice": { side: BROWN, top: "#9c4f24" },
  "nasi-campur": { side: CHILLI, top: "#c98a3c" },
  "nasi-goreng": { rice: "#e0a765", side: LEAF },
  "ayam-penyet": { side: CHILLI, top: "#d29136" },
  "ayam-gepuk": { side: "#d9683a", top: "#c07f2c" },
  "nasi-briyani": { rice: "#f3c65e", side: LEAF, top: BROWN },
  gyudon: { side: "#c9a27a", top: BROWN },
};

function Rice({ look }: { look: RiceLook }) {
  return (
    <>
      {look.leaf && <path d="M10 33C16 18 40 12 55 24 52 45 24 54 10 33z" fill={LEAF} />}
      <path d="M17 35c0-10 7-17 16-17s14 8 14 16-7 11-15 11-15-3-15-10z" fill={look.rice ?? "#fffdf4"} />
      <path d="M23 29l3 1M30 24l2 2M37 29l3-1M27 37l3-1" stroke="#0002" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M17 42c5 5 12 7 20 5" stroke={look.side} strokeWidth="6" strokeLinecap="round" fill="none" />
      {look.top === undefined && (
        <>
          <circle cx="42" cy="38" r="7.5" fill="#fff" stroke="#0001" />
          <circle cx="42" cy="38" r="3.6" fill={GOLD} />
        </>
      )}
      {look.top && <path d="M33 33l13-4M34 38.5l13-4" stroke={look.top} strokeWidth="4.6" strokeLinecap="round" />}
    </>
  );
}

function Food({ dish }: { dish: Dish }) {
  // We don't know what a typed dish looks like, so the plate stays empty.
  if (dish.custom) return <path d="M32 18a14 14 0 0113 9" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />;
  const spicy = dish.flavours.includes("spicy");
  switch (dish.kind) {
    case "rice":
      return <Rice look={RICE[dish.id] ?? { side: spicy ? CHILLI : LEAF }} />;
    case "noodles":
      return (
        <>
          <circle cx="32" cy="32" r="17" fill={dish.flavours.includes("soupy") ? (spicy ? "#d9683a" : "#e9cf94") : "#c98a3c"} />
          <path d="M20 30c4-8 12-9 17-4s1 12-5 11-6-8 0-9 12 4 10 11M19 37c5 7 14 9 22 4M23 24c6-5 15-4 20 4" stroke="#fbe7a6" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M39 39l5 4M42 37l4 1" stroke={LEAF} strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    case "soup":
      return (
        <>
          <circle cx="32" cy="32" r="17" fill={dish.id === "porridge" ? "#fffdf4" : spicy ? "#cf4527" : "#a8672f"} />
          <circle cx="27" cy="29" r="5" fill="#f3dcae" />
          <circle cx="37" cy="36" r="5.5" fill="#f3dcae" />
          <circle cx="38" cy="25" r="2.4" fill={GOLD} opacity=".85" />
          <circle cx="26" cy="39" r="1.8" fill={GOLD} opacity=".85" />
          <path d="M30 22l4 2M42 30l1 4" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case "grill":
      return (
        <>
          {[0, 9, 18].map((y) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <path d="M15 27L49 18" stroke="#d8b98a" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M22 25.1l5-1.3M30 23l5-1.3M38 20.9l4-1" stroke={BROWN} strokeWidth="6.4" strokeLinecap="round" />
            </g>
          ))}
        </>
      );
    case "bread":
      return (
        <>
          <circle cx="31" cy="32" r="14.5" fill={GOLD} />
          <path d="M31 32c0-3 5-3 5 1s-7 6-10 1 1-12 8-11 10 9 6 15" stroke="#b97a22" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="44" cy="43" r="6.5" fill="#fff" />
          <circle cx="44" cy="43" r="4.6" fill={spicy ? CHILLI : "#b5562b"} />
        </>
      );
    case "bites":
      return (
        <>
          {[[25, 27], [40, 28], [32, 40]].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y} r="7" fill="#fffdf4" />
              <circle cx={x} cy={y} r="3.4" fill={spicy ? CHILLI : "#ec8a62"} />
            </g>
          ))}
          <path d="M20 41l4 3M45 38l3 3" stroke={LEAF} strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "salad":
      return (
        <>
          <path d="M20 34c-2-9 6-14 11-9 3-7 14-4 13 4 6 3 3 13-4 12-4 7-13 5-14-1-4 0-6-3-6-6z" fill={LEAF} />
          <path d="M26 35c4-1 7-4 8-8M33 40c3-2 6-5 7-9" stroke="#a9d49b" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="29" cy="30" r="3.2" fill={CHILLI} />
          <circle cx="39" cy="37" r="3.2" fill={CHILLI} />
        </>
      );
    default:
      return (
        <>
          <path d="M17 34c-1-8 7-13 14-12s10 6 8 11-6 5-10 8-11 1-12-7z" fill={spicy ? "#b8401f" : BROWN} />
          <path d="M23 29l5 5M29 27l4 4" stroke="#5f3013" strokeWidth="2" strokeLinecap="round" />
          <path d="M38 40l7-4M37 44l9-2M41 36l5-6" stroke={GOLD} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="45" cy="25" r="3.4" fill={LEAF} />
        </>
      );
  }
}

/** An enamel plate seen from above. Decorative: the dish name is always next to it. */
export function Plate({ dish, size = 60 }: { dish: Dish; size?: number | string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="flex-none">
      <circle cx="32" cy="32" r="31" fill="#fff" />
      <circle cx="32" cy="32" r="29.4" fill="none" stroke="#0f5a46" strokeWidth="2.6" />
      <circle cx="32" cy="32" r="22" fill="#dcebe3" />
      <Food dish={dish} />
    </svg>
  );
}
