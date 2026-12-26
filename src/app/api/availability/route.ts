import type { NextRequest } from "next/server";
import { getService, getStylist } from "@/config/salon";
import { getBooking, slotsOn } from "@/lib/bookings";
import { isDate } from "@/lib/time";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const date = q.get("date") ?? "";
  const service = q.get("service") ?? "";
  const stylist = q.get("stylist") || undefined;
  if (!isDate(date) || !getService(service) || (stylist && !getStylist(stylist))) {
    return Response.json({ error: "Unknown date, service or stylist." }, { status: 400 });
  }
  // When moving a booking, its own time counts as free.
  const moving = q.get("moving");
  const own = moving ? await getBooking(moving) : null;
  const slots = await slotsOn(date, service, stylist, own?.id);
  return Response.json({ times: slots.map((s) => s.start) }, { headers: { "Cache-Control": "no-store" } });
}
