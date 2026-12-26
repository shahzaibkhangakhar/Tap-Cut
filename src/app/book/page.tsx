import type { Metadata } from "next";
import { Footer, Header } from "@/components/chrome";
import { getService, getStylist } from "@/config/salon";
import { salonNow } from "@/lib/time";
import { BookingForm } from "./booking-form";

export const metadata: Metadata = { title: "Book a visit" };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function BookPage({ searchParams }: { searchParams: Search }) {
  const { service, stylist } = await searchParams;
  return (
    <>
      <Header />
      <main id="main" className="wrap min-h-[calc(100svh-4rem)] py-10 md:py-16">
        <h1 className="text-[clamp(2.5rem,5vw,4.5rem)]">Book a visit</h1>
        <BookingForm
          today={salonNow().date}
          initialService={getService(String(service))?.id ?? ""}
          initialStylist={getStylist(String(stylist))?.id}
        />
      </main>
      <Footer />
    </>
  );
}
