"use client";

import { shades, type Shade } from "@/config/shades";

export function ShadePicker({ value, onChange, label }: { value: Shade; onChange: (s: Shade) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="pointer-events-auto flex gap-1">
      {shades.map((s) => (
        <button
          key={s.id}
          type="button"
          title={s.name}
          aria-label={s.name}
          aria-pressed={s.id === value.id}
          onClick={() => onChange(s)}
          className="grid size-10 place-items-center rounded-full border-2 border-transparent aria-pressed:border-current"
        >
          <span
            className="size-7 rounded-full"
            style={{ background: `linear-gradient(100deg, ${s.dark}, ${s.light} 45%, ${s.dark} 58%, ${s.light})` }}
          />
        </button>
      ))}
    </div>
  );
}
