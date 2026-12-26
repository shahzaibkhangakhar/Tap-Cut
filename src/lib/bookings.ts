import "server-only";
import { randomBytes } from "node:crypto";
import type { Row } from "@libsql/client";
import { getService, salon } from "@/config/salon";
import { run } from "./db";
import { findSlots, type Busy } from "./slots";
import { salonNow, toInstant } from "./time";

export type Status = "booked" | "done" | "no_show" | "cancelled" | "blocked";

export type Booking = {
  id: number;
  token: string;
  status: Status;
  serviceId: string;
  stylistId: string;
  date: string;
  start: number;
  end: number;
  price: number;
  name: string;
  email: string;
  phone: string;
  note: string;
};

const toBooking = (r: Row): Booking => ({
  id: Number(r.id),
  token: String(r.token),
  status: r.status as Status,
  serviceId: String(r.service_id),
  stylistId: String(r.stylist_id),
  date: String(r.date),
  start: Number(r.start_min),
  end: Number(r.end_min),
  price: Number(r.price),
  name: String(r.name),
  email: String(r.email),
  phone: String(r.phone),
  note: String(r.note),
});

export async function busyOn(date: string, exceptId = 0): Promise<Busy[]> {
  const { rows } = await run({
    sql: `SELECT stylist_id, start_min, end_min FROM bookings
          WHERE date = ? AND status <> 'cancelled' AND id <> ?`,
    args: [date, exceptId],
  });
  return rows.map((r) => ({
    stylistId: String(r.stylist_id),
    start: Number(r.start_min),
    end: Number(r.end_min),
  }));
}

export async function slotsOn(date: string, serviceId: string, stylistId?: string, exceptId = 0) {
  const service = getService(serviceId);
  if (!service) return [];
  return findSlots({ date, service, stylistId, busy: await busyOn(date, exceptId), now: salonNow() });
}

/** Free stylists for one start time, least busy first so "anyone" is shared fairly. */
async function freeStylists(date: string, start: number, serviceId: string, stylistId?: string, exceptId = 0) {
  const service = getService(serviceId);
  if (!service) return [];
  const busy = await busyOn(date, exceptId);
  const slot = findSlots({ date, service, stylistId, busy, now: salonNow() }).find((s) => s.start === start);
  const load = (id: string) =>
    busy.filter((b) => b.stylistId === id).reduce((sum, b) => sum + b.end - b.start, 0);
  return (slot?.stylistIds ?? []).sort((a, b) => load(a) - load(b));
}

export type NewBooking = {
  serviceId: string;
  stylistId?: string;
  date: string;
  start: number;
  name: string;
  email: string;
  phone: string;
  note: string;
};

export async function createBooking(
  input: NewBooking,
): Promise<{ ok: true; booking: Booking } | { ok: false; reason: "taken" | "limit" }> {
  const service = getService(input.serviceId);
  if (!service) return { ok: false, reason: "taken" };

  const { rows } = await run({
    sql: `SELECT COUNT(*) AS n FROM bookings WHERE email = ? AND status = 'booked' AND date >= ?`,
    args: [input.email, salonNow().date],
  });
  if (Number(rows[0].n) >= salon.maxUpcomingPerEmail) return { ok: false, reason: "limit" };

  const end = input.start + service.minutes;
  for (const stylistId of await freeStylists(input.date, input.start, service.id, input.stylistId)) {
    // Check and insert are one statement, so two people can never get the same slot.
    const result = await run({
      sql: `INSERT INTO bookings (token, status, service_id, stylist_id, date, start_min, end_min, price, name, email, phone, note)
            SELECT ?, 'booked', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            WHERE NOT EXISTS (
              SELECT 1 FROM bookings WHERE date = ? AND stylist_id = ? AND status <> 'cancelled'
                AND start_min < ? AND end_min > ?)
            RETURNING *`,
      args: [
        randomBytes(18).toString("base64url"), service.id, stylistId, input.date, input.start, end,
        service.price, input.name, input.email, input.phone, input.note,
        input.date, stylistId, end, input.start,
      ],
    });
    if (result.rows[0]) return { ok: true, booking: toBooking(result.rows[0]) };
  }
  return { ok: false, reason: "taken" };
}

export async function getBooking(token: string) {
  const { rows } = await run({
    sql: `SELECT * FROM bookings WHERE token = ? AND status <> 'blocked'`,
    args: [token],
  });
  return rows[0] ? toBooking(rows[0]) : null;
}

export function canChange(b: Booking) {
  const cutoff = toInstant(b.date, b.start).getTime() - salon.changeCutoffHours * 3_600_000;
  return b.status === "booked" && Date.now() < cutoff;
}

export async function cancelBooking(b: Booking) {
  await run({ sql: `UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'booked'`, args: [b.id] });
}

export async function moveBooking(b: Booking, date: string, start: number) {
  const end = start + (b.end - b.start);
  // A move keeps the same stylist, and must follow the same rules as a new booking.
  const free = await freeStylists(date, start, b.serviceId, b.stylistId, b.id);
  if (!free.length) return false;
  const result = await run({
    sql: `UPDATE bookings SET date = ?, start_min = ?, end_min = ?
          WHERE id = ? AND status = 'booked' AND NOT EXISTS (
            SELECT 1 FROM bookings o WHERE o.date = ? AND o.stylist_id = ? AND o.status <> 'cancelled'
              AND o.id <> ? AND o.start_min < ? AND o.end_min > ?)`,
    args: [date, start, end, b.id, date, b.stylistId, b.id, end, start],
  });
  return result.rowsAffected === 1;
}

/* Dashboard */

export async function bookingsOn(date: string) {
  const { rows } = await run({ sql: `SELECT * FROM bookings WHERE date = ? ORDER BY start_min, id`, args: [date] });
  return rows.map(toBooking);
}

export async function setStatus(id: number, status: "done" | "no_show" | "cancelled") {
  await run({
    sql: `UPDATE bookings SET status = ? WHERE id = ? AND status IN ('booked','done','no_show')`,
    args: [status, id],
  });
}

export async function blockTime(stylistId: string, date: string, start: number, end: number, reason: string) {
  const result = await run({
    sql: `INSERT INTO bookings (token, status, service_id, stylist_id, date, start_min, end_min, name)
          SELECT ?, 'blocked', '', ?, ?, ?, ?, ?
          WHERE NOT EXISTS (
            SELECT 1 FROM bookings WHERE date = ? AND stylist_id = ? AND status <> 'cancelled'
              AND start_min < ? AND end_min > ?)`,
    args: [randomBytes(18).toString("base64url"), stylistId, date, start, end, reason, date, stylistId, end, start],
  });
  return result.rowsAffected === 1;
}

export async function unblockTime(id: number) {
  await run({ sql: `DELETE FROM bookings WHERE id = ? AND status = 'blocked'`, args: [id] });
}
