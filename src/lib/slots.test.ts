import assert from "node:assert/strict";
import { test } from "node:test";
import { getService } from "../config/salon";
import { findSlots } from "./slots";
import { clock, isDate, salonNow, toInstant } from "./time";

const now = { date: "2027-02-01", minutes: 600 }; // Monday 10:00
const cut = getService("cut-long")!;
const base = { service: cut, busy: [], now };

test("closed days, past days and days beyond the window offer nothing", () => {
  assert.equal(findSlots({ ...base, date: "2027-02-07" }).length, 0); // Sunday
  assert.equal(findSlots({ ...base, date: "2027-01-30" }).length, 0);
  assert.equal(findSlots({ ...base, date: "2027-06-01" }).length, 0);
});

test("the last slot ends exactly at closing time", () => {
  const slots = findSlots({ ...base, date: "2027-02-05" });
  assert.equal(clock(slots[0].start), "09:00");
  assert.equal(clock(slots.at(-1)!.start), "18:00");
});

test("busy time blocks overlaps but not back-to-back visits", () => {
  const starts = findSlots({
    ...base, date: "2027-02-05", stylistId: "mira",
    busy: [{ stylistId: "mira", start: 660, end: 720 }],
  }).map((s) => clock(s.start));
  assert.ok(starts.includes("10:00") && starts.includes("12:00"));
  assert.ok(!starts.includes("10:15") && !starts.includes("11:45"));
});

test("stylists are skipped on days off and for services they do not do", () => {
  assert.equal(findSlots({ ...base, date: "2027-02-02", stylistId: "mira" }).length, 0); // Tuesday
  assert.equal(findSlots({ ...base, date: "2027-02-05", stylistId: "mira", service: getService("balayage")! }).length, 0);
});

test("same-day bookings respect the lead time", () => {
  const slots = findSlots({ ...base, date: "2027-02-05", now: { date: "2027-02-05", minutes: 610 } });
  assert.equal(clock(slots[0].start), "11:15");
});

test("lead time carries over midnight", () => {
  const slots = findSlots({ ...base, date: "2027-02-05", now: { date: "2027-02-04", minutes: 1439 } });
  assert.equal(clock(slots[0].start), "09:00");
});

test("salon time converts correctly in winter and summer", () => {
  assert.equal(toInstant("2027-01-15", 600).toISOString(), "2027-01-15T09:00:00.000Z");
  assert.equal(toInstant("2027-07-15", 600).toISOString(), "2027-07-15T08:00:00.000Z");
  assert.equal(toInstant("2027-03-28", 600).toISOString(), "2027-03-28T08:00:00.000Z"); // clocks change
  assert.deepEqual(salonNow(new Date("2027-07-15T22:30:00Z")), { date: "2027-07-16", minutes: 30 });
});

test("impossible dates are rejected", () => {
  assert.ok(isDate("2027-02-28"));
  assert.ok(!isDate("2027-02-30") && !isDate("27-2-3"));
});
