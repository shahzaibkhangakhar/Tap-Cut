import "server-only";
import { getService, getStylist, salon } from "@/config/salon";
import type { Booking } from "./bookings";
import { clock, longDate } from "./time";

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Sends a plain-text email. A failed email must never undo a booking, so it only logs. */
export async function sendBookingEmail(b: Booking, kind: "confirmed" | "moved" | "cancelled") {
  if (!emailEnabled()) return;
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const text = [
    `Hi ${b.name},`,
    "",
    { confirmed: "Your appointment is booked.", moved: "Your appointment has moved.", cancelled: "Your appointment is cancelled." }[kind],
    "",
    `${getService(b.serviceId)?.name} with ${getStylist(b.stylistId)?.name}`,
    `${longDate(b.date)}, ${clock(b.start)}`,
    salon.address.join(", "),
    "",
    kind === "cancelled" ? `Book again: ${site}/book` : `Change or cancel: ${site}/booking/${b.token}`,
    "",
    salon.name,
  ].join("\n");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: b.email,
        subject: `${salon.name}: appointment ${kind}, ${longDate(b.date)} ${clock(b.start)}`,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Booking email failed", res.status);
  } catch (error) {
    console.error("Booking email failed", error);
  }
}
