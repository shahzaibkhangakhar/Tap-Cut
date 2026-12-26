"use server";

import { after } from "next/server";
import { z } from "zod";
import { getService, getStylist, salon } from "@/config/salon";
import { canChange, cancelBooking, createBooking, getBooking, moveBooking } from "@/lib/bookings";
import { sendBookingEmail } from "@/lib/email";
import { isDate } from "@/lib/time";

const Details = z.object({
  serviceId: z.string().refine((v) => getService(v)),
  stylistId: z.string().refine((v) => v === "" || getStylist(v)),
  date: z.string().refine(isDate),
  start: z.number().int().min(0).max(1439),
  name: z.string().trim().min(2, "Enter your name.").max(80, "That name is too long."),
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter an email address like name@example.com.")),
  phone: z.string().trim().max(30).regex(/^\+?[\d\s()/-]{6,}$/, "Enter a phone number with at least 6 digits."),
  note: z.string().trim().max(500, "Keep the note under 500 characters."),
  website: z.string(),
});

export type BookResult =
  | { ok: true; token: string }
  | { ok: false; message: string; fields?: Partial<Record<"name" | "email" | "phone" | "note", string>>; taken?: boolean };

export async function book(input: z.input<typeof Details>): Promise<BookResult> {
  const parsed = Details.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Check the highlighted details.", fields };
  }
  const { website, stylistId, ...rest } = parsed.data;
  // Hidden field that only bots fill in.
  if (website) return { ok: false, message: "This booking could not be sent. Please call the salon." };

  const result = await createBooking({ ...rest, stylistId: stylistId || undefined });
  if (!result.ok) {
    return result.reason === "taken"
      ? { ok: false, taken: true, message: "Someone just took that time. Pick another one." }
      : { ok: false, message: `This email already has ${salon.maxUpcomingPerEmail} upcoming visits. Call us to add more.` };
  }
  after(() => sendBookingEmail(result.booking, "confirmed"));
  return { ok: true, token: result.booking.token };
}

export type ChangeResult = { ok: boolean; message?: string };
const tooLate = { ok: false, message: "This visit can no longer be changed online. Please call the salon." };

export async function cancel(token: string): Promise<ChangeResult> {
  const booking = await getBooking(String(token));
  if (!booking || !canChange(booking)) return tooLate;
  await cancelBooking(booking);
  after(() => sendBookingEmail(booking, "cancelled"));
  return { ok: true };
}

export async function move(token: string, date: string, start: number): Promise<ChangeResult> {
  const booking = await getBooking(String(token));
  if (!booking || !canChange(booking)) return tooLate;
  if (!isDate(String(date)) || !Number.isInteger(start) || !(await moveBooking(booking, date, start))) {
    return { ok: false, message: "That time is no longer free. Pick another one." };
  }
  after(() => sendBookingEmail({ ...booking, date, start }, "moved"));
  return { ok: true };
}
