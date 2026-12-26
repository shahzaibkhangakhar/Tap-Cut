import { salon } from "../config/salon";

/** Dates are salon-local "YYYY-MM-DD"; times are minutes from salon midnight. */

const pad = (n: number) => String(n).padStart(2, "0");

export function salonNow(at = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: salon.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const clock = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

export function parseClock(value: string) {
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const min = Number(m[1]) * 60 + Number(m[2]);
  return Number(m[1]) < 24 && Number(m[2]) < 60 ? min : null;
}

export function longDate(date: string) {
  return new Intl.DateTimeFormat(salon.locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function duration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
}

export function price(amount: number) {
  return new Intl.NumberFormat(salon.locale, {
    style: "currency",
    currency: salon.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Real instant of a salon-local date and time, correct across clock changes. */
export function toInstant(date: string, minutes: number) {
  const wanted = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000;
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    const seen = salonNow(new Date(guess));
    const seenMs = Date.parse(`${seen.date}T00:00:00Z`) + seen.minutes * 60_000;
    guess += wanted - seenMs;
  }
  return new Date(guess);
}
