import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/chrome";
import { getService, getStylist, salon } from "@/config/salon";
import { canChange, getBooking } from "@/lib/bookings";
import { emailEnabled } from "@/lib/email";
import { clock, duration, longDate, price, salonNow } from "@/lib/time";
import { ManageBooking } from "./manage-booking";

export const metadata: Metadata = { title: "Your visit", robots: { index: false, follow: false } };

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ new?: string }> };

export default async function BookingPage({ params, searchParams }: Props) {
  const booking = await getBooking((await params).token);
  if (!booking) notFound();
  const isNew = (await searchParams).new === "1" && booking.status === "booked";
  const service = getService(booking.serviceId);
  const stylist = getStylist(booking.stylistId);
  const title = {
    booked: isNew ? `You are booked, ${booking.name.split(" ")[0]}` : "Your visit",
    cancelled: "This visit is cancelled",
    done: "Thanks for coming in",
    no_show: "We missed you",
    blocked: "",
  }[booking.status];

  return (
    <>
      <Header />
      <main id="main" className="wrap min-h-[calc(100svh-4rem)] py-10 md:py-16">
        <h1 className="max-w-[14em] text-[clamp(2.5rem,5vw,4.5rem)]">{title}</h1>
        <div className="mt-10 grid items-start gap-x-16 gap-y-12 lg:grid-cols-[26rem_1fr]">
          <div className={`rounded-lg bg-mist p-7 ${booking.status === "cancelled" ? "line-through opacity-70" : ""}`}>
            <p className="font-display text-6xl font-semibold tabular-nums tracking-tight">{clock(booking.start)}</p>
            <p className="mt-1 font-display text-2xl font-semibold">{longDate(booking.date)}</p>
            <p className="mt-6 text-lg">{service?.name ?? "Appointment"} with {stylist?.name ?? "our team"}</p>
            <p className="text-lg">{duration(booking.end - booking.start)}, {service?.from && "from "}{price(booking.price)}</p>
            <address className="mt-6 not-italic">{salon.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
          </div>
          {booking.status === "booked" ? (
            <div>
              {isNew && (
                <p className="mb-6 max-w-lg text-lg">
                  {emailEnabled() ? "We are emailing you these details. " : ""}
                  Bookmark this page: it is where you can move or cancel your visit.
                </p>
              )}
              <a href={`/booking/${booking.token}/calendar`} className="button">Add to calendar</a>
              <ManageBooking
                token={booking.token}
                serviceId={booking.serviceId}
                stylistId={booking.stylistId}
                today={salonNow().date}
                changeable={canChange(booking)}
              />
            </div>
          ) : (
            <Link href="/book" className="button w-fit">Book a new visit</Link>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
