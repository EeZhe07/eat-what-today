/** A bookmark, filled once saved. The word is always next to it. */
export function SaveMark({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 20" width="13" height="16" aria-hidden="true" className={`flex-none ${on ? "text-chilli" : ""}`}>
      <path d="M2 2h12v15.5l-6-4.6-6 4.6z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}
