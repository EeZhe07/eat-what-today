"use client";

export function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (on: boolean) => void; label: string; sub?: string }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left">
      <span>
        <span className="block text-lg font-semibold">{label}</span>
        {sub && <span className="block text-[0.9375rem] leading-snug text-ink-soft">{sub}</span>}
      </span>
      <span className="switch" aria-hidden="true" />
    </button>
  );
}
