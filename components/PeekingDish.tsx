import { useId } from "react";

/** The one from the app's icon: a covered dish with someone looking out. Decorative. */
export function PeekingDish({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-396 -424 792 492" aria-hidden="true" className={`peek ${className}`}>
      <ellipse cy="34" rx="392" ry="34" fill="#12302a" opacity=".16" />
      <ellipse cy="14" rx="380" ry="40" fill="#fff" />
      <path d="M-380 14a380 40 0 00760 0a380 46 0 01-760 0z" fill="#0f5a46" />
      <ellipse cy="6" rx="306" ry="22" fill="#cfe0d7" />
      <path d="M-284-120V4C-200 28 200 28 284 4V-6z" fill="#12302a" />
      <g className="peek-eyes">
        <g fill="#fff"><circle cx="-176" cy="-36" r="33" /><circle cx="-92" cy="-32" r="33" /></g>
        <g fill="#12302a"><circle cx="-172" cy="-33" r="19" /><circle cx="-88" cy="-29" r="19" /></g>
        <g fill="#fff"><circle cx="-165" cy="-42" r="6.6" /><circle cx="-81" cy="-38" r="6.6" /></g>
      </g>
      <g className="peek-lid"><g transform="rotate(10 300 -6)"><Lid /></g></g>
    </svg>
  );
}

/** Just the cover, for lifting off a dish that has been picked. Sits level, in the same place as above. */
export function Cover({ className = "" }: { className?: string }) {
  return <svg viewBox="-396 -424 792 492" aria-hidden="true" className={className}><Lid /></svg>;
}

function Lid() {
  const clip = useId();
  return (
    <>
      <path d="M-13-348h26v34h-26z" fill="#d9bd4e" />
      <circle cy="-366" r="31" fill="#12302a" />
      <clipPath id={clip}><path d="M-290-14C-290-200-166-322 0-322S290-200 290-14z" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d="M-300-330h600V0h-600z" fill="#f8e48a" />
        <path d="M120-330C250-240 250-90 196 0h114v-330z" fill="#eed06a" />
      </g>
      <path d="M-236-92c10-84 52-142 114-176" fill="none" stroke="#fff" strokeWidth="22" strokeLinecap="round" />
      <rect x="-306" y="-28" width="612" height="34" rx="17" fill="#d9bd4e" />
      <g transform="translate(8 -158) scale(1.02)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-48-54C-50-112 50-114 50-54 50-14 2-18 2 24M2 80h.01" stroke="#fff" strokeWidth="72" />
        <path d="M-48-54C-50-112 50-114 50-54 50-14 2-18 2 24M2 80h.01" stroke="#c5271d" strokeWidth="43" />
      </g>
    </>
  );
}
