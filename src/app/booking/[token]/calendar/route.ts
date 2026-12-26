import { getService, getStylist, salon } from "@/config/salon";
import { getBooking } from "@/lib/bookings";
import { toInstant } from "@/lib/time";

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&");

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const booking = await getBooking((await params).token);
  if (!booking || booking.status !== "booked") return new Response("Not found", { status: 404 });
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tap&Cut//Booking//EN",
    "BEGIN:VEVENT",
    `UID:booking-${booking.id}@tapandcut`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(toInstant(booking.date, booking.start))}`,
    `DTEND:${stamp(toInstant(booking.date, booking.end))}`,
    `SUMMARY:${esc(`${getService(booking.serviceId)?.name} at ${salon.name}`)}`,
    `DESCRIPTION:${esc(`With ${getStylist(booking.stylistId)?.name}`)}`,
    `LOCATION:${esc(salon.address.join(", "))}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tap-and-cut.ics"',
      "Cache-Control": "no-store",
    },
  });
}
