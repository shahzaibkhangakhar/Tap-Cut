import { salon, team, type Service, type Stylist } from "../config/salon";
import { addDays, isDate, weekday } from "./time";

export type Busy = { stylistId: string; start: number; end: number };
export type Slot = { start: number; stylistIds: string[] };
type Now = { date: string; minutes: number };

export const stylistsFor = (service: Service) => team.filter((s) => s.does.includes(service.group));

export function openingHours(date: string) {
  return salon.closedDates.includes(date) ? null : salon.hours[weekday(date)];
}

export const worksOn = (stylist: Stylist, date: string) =>
  openingHours(date) !== null && !stylist.daysOff.includes(weekday(date));

export function inBookingWindow(date: string, now: Now) {
  return isDate(date) && date >= now.date && date <= addDays(now.date, salon.daysAhead);
}

/** Every start time on `date` with at least one free stylist. */
export function findSlots(opts: {
  date: string;
  service: Service;
  stylistId?: string;
  busy: Busy[];
  now: Now;
}): Slot[] {
  const { date, service, stylistId, busy, now } = opts;
  const hours = openingHours(date);
  if (!hours || !inBookingWindow(date, now)) return [];

  const candidates = stylistsFor(service).filter(
    (s) => (!stylistId || s.id === stylistId) && worksOn(s, date),
  );
  // Minutes on `date`'s own clock before which nothing can be booked. The lead
  // time can run past midnight, so count whole days between now and `date`.
  const daysUntil = (Date.parse(date) - Date.parse(now.date)) / 86_400_000;
  const earliest = now.minutes + salon.leadMinutes - daysUntil * 1440;

  const slots: Slot[] = [];
  for (let start = hours.open; start + service.minutes <= hours.close; start += salon.slotMinutes) {
    if (start < earliest) continue;
    const end = start + service.minutes;
    const free = candidates.filter(
      (s) => !busy.some((b) => b.stylistId === s.id && b.start < end && b.end > start),
    );
    if (free.length) slots.push({ start, stylistIds: free.map((s) => s.id) });
  }
  return slots;
}
