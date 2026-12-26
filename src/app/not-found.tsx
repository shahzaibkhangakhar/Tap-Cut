import Link from "next/link";
import { Header } from "@/components/chrome";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="wrap py-24">
        <h1 className="text-[clamp(2.5rem,5vw,4.5rem)]">That page is not here</h1>
        <p className="mt-5 max-w-md text-lg">If you followed a booking link, check that the whole address was copied.</p>
        <Link href="/book" className="button mt-8">Book a visit</Link>
      </main>
    </>
  );
}
