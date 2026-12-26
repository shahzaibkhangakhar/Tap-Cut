"use client";

import { useEffect, useState } from "react";
import { getService, getStylist, salon } from "@/config/salon";
import { stylistsFor, worksOn } from "@/lib/slots";
import { addDays, clock, longDate, weekday } from "@/lib/time";

export type When = { date: string; start: number };

type Props = {
  serviceId: string;
  stylistId: string;
  today: string;
  value: When | null;
  onChange: (value: When | null) => void;
  /** Token of a booking being moved, so its own time counts as free. */
  moving?: string;
  /** Change this to load the times again. */
  refresh?: number;
};

const PAGE = 14;
const parts = [
  { name: "Morning", from: 0, to: 720 },
  { name: "Afternoon", from: 720, to: 1020 },
  { name: "Evening", from: 1020, to: 1440 },
];
const part = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(salon.locale, { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export function DayTimePicker({ serviceId, stylistId, today, value, onChange, moving, refresh = 0 }: Props) {
  const service = getService(serviceId)!;
  const stylist = getStylist(stylistId);
  const people = stylist ? [stylist] : stylistsFor(service);
  const isOpen = (d: string) => people.some((s) => worksOn(s, d));

  // Weeks start on Monday.
  const firstMonday = addDays(today, -((weekday(today) + 6) % 7));
  const lastDay = addDays(today, salon.daysAhead);
  const [date, setDate] = useState(() => {
    let d = value?.date ?? today;
    while (!isOpen(d) && d < lastDay) d = addDays(d, 1);
    return d;
  });
  const [page, setPage] = useState(() =>
    Math.floor((Date.parse(date) - Date.parse(firstMonday)) / 86_400_000 / PAGE),
  );
  const [attempt, setAttempt] = useState(0);
  const key = [date, serviceId, stylistId, refresh, attempt].join("|");
  const [result, setResult] = useState<{ key: string; times: number[] | null }>({ key: "", times: [] });
  const loading = result.key !== key;

  useEffect(() => {
    const abort = new AbortController();
    const query = new URLSearchParams({ date, service: serviceId, stylist: stylistId, ...(moving && { moving }) });
    fetch(`/api/availability?${query}`, { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { times: number[] }) => setResult({ key, times: data.times }))
      .catch(() => !abort.signal.aborted && setResult({ key, times: null }));
    return () => abort.abort();
  }, [key, date, serviceId, stylistId, moving]);

  const start = addDays(firstMonday, page * PAGE);
  const days = Array.from({ length: PAGE }, (_, i) => addDays(start, i));
  const pickDay = (d: string) => {
    setDate(d);
    onChange(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="font-display text-xl font-semibold" aria-live="polite">
          {part(days[0], { day: "numeric", month: "short" })} to {part(days[PAGE - 1], { day: "numeric", month: "short" })}
        </p>
        <div className="flex gap-2">
          <PageButton label="Earlier days" path="M12 4l-6 6 6 6" disabled={page === 0} onClick={() => setPage(page - 1)} />
          <PageButton label="Later days" path="M8 4l6 6-6 6" disabled={addDays(start, PAGE) > lastDay} onClick={() => setPage(page + 1)} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-2" role="group" aria-label="Day">
        {days.map((d) => (
          <button
            key={d}
            type="button"
            className="choice flex min-h-16 flex-col items-center justify-center"
            aria-label={longDate(d)}
            aria-pressed={d === date}
            disabled={d < today || d > lastDay || !isOpen(d)}
            onClick={() => pickDay(d)}
          >
            <span className="text-sm">{part(d, { weekday: "short" })}</span>
            <span className="text-lg font-semibold tabular-nums">{Number(d.slice(8))}</span>
          </button>
        ))}
      </div>

      <h3 className="mt-7 text-xl">{longDate(date)}</h3>
      <div className="mt-3 min-h-44" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="text-soft">Looking up free times…</p>
        ) : result.times === null ? (
          <p>
            The free times did not load.{" "}
            <button type="button" className="link font-semibold" onClick={() => setAttempt(attempt + 1)}>Try again</button>
          </p>
        ) : result.times.length === 0 ? (
          <p>Nothing left on this day. Pick another day{stylist ? " or choose any stylist" : ""}.</p>
        ) : (
          parts.map(({ name, from, to }) => {
            const times = result.times!.filter((t) => t >= from && t < to);
            if (!times.length) return null;
            return (
              <div key={name} className="mb-5" role="group" aria-label={name}>
                <p className="mb-2 font-medium">{name}</p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
                  {times.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="choice min-h-11 text-center tabular-nums"
                      aria-pressed={value?.date === date && value.start === t}
                      onClick={() => onChange({ date, start: t })}
                    >
                      {clock(t)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function PageButton({ label, path, ...rest }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} className="choice grid size-11 place-items-center" {...rest}>
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={path} /></svg>
    </button>
  );
}
