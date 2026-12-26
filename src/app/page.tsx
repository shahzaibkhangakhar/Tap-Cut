import Link from "next/link";
import { Footer, Header } from "@/components/chrome";
import { Hero } from "@/components/hero";
import { Studio } from "@/components/studio";
import { Swatch } from "@/components/swatch";
import { salon, services, team } from "@/config/salon";
import { clock, duration, price } from "@/lib/time";

const groups = ["Cut", "Colour", "Finish"] as const;
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function Home() {
  const map = `https://www.openstreetmap.org/search?query=${encodeURIComponent(salon.address.join(", "))}`;
  return (
    <>
      <Header />
      <main id="main">
        <Hero />

        <section id="prices" className="wrap py-20 md:py-32">
          <div className="grid gap-x-16 gap-y-12 md:grid-cols-[1fr_2fr]">
            <div className="md:sticky md:top-28 md:self-start">
              <h2 className="text-[clamp(2.25rem,4.4vw,4rem)]">Prices, all of them</h2>
              <p className="mt-5 max-w-sm text-lg text-soft">
                Where it says “from”, the total depends on length and thickness. Your stylist confirms it before starting.
              </p>
            </div>
            <div className="grid gap-14">
              {groups.map((group) => (
                <div key={group}>
                  <h3 className="text-3xl">{group}</h3>
                  <ul className="mt-4 border-t-2 border-ink">
                    {services.filter((s) => s.group === group).map((s) => (
                      <li key={s.id} className="border-b border-ink/20">
                        <Link href={`/book?service=${s.id}`} className="group grid grid-cols-[1fr_auto] gap-x-6 py-5">
                          <span className="text-xl font-semibold group-hover:text-copper group-hover:underline group-hover:underline-offset-4">{s.name}</span>
                          <span className="text-right text-xl font-semibold tabular-nums">
                            {s.from && <span className="text-base font-normal text-soft">from </span>}{price(s.price)}
                          </span>
                          <span className="mt-1 text-soft">{s.note}</span>
                          <span className="mt-1 whitespace-nowrap text-right text-soft">{duration(s.minutes)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Studio />

        <section id="team" className="bg-mist">
          <div className="wrap py-20 md:py-32">
            <h2 className="max-w-[12em] text-[clamp(2.25rem,4.4vw,4rem)]">Pick your stylist, or take whoever is free first</h2>
            <ul className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {team.map((s, i) => (
                <li key={s.id} className="flex flex-col">
                  <div className="overflow-hidden border-t-[6px] border-ink"><Swatch colour={s.swatch} seed={i + 1} /></div>
                  <h3 className="mt-5 text-3xl">{s.name}</h3>
                  <p className="mt-1 font-semibold">{s.role}</p>
                  <p className="mb-4 mt-2 text-soft">{s.about}</p>
                  <Link href={`/book?stylist=${s.id}`} className="link mt-auto w-fit py-1 font-semibold">Book with {s.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="visit" className="wrap grid gap-x-16 gap-y-12 py-20 md:grid-cols-2 md:py-32">
          <div>
            <h2 className="text-[clamp(2.25rem,4.4vw,4rem)]">Come by</h2>
            <address className="mt-6 text-xl not-italic leading-relaxed">
              {salon.address.map((line) => <span key={line} className="block">{line}</span>)}
            </address>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-lg">
              <a className="link" href={map} target="_blank" rel="noreferrer">Open map</a>
              <a className="link" href={`tel:${salon.phone.replace(/\s/g, "")}`}>{salon.phone}</a>
            </p>
            <p className="mt-8 max-w-md text-soft">
              Plans change. You can move or cancel online up to {salon.changeCutoffHours} hours before your visit.
            </p>
            <Link href="/book" className="button mt-8">Book a visit</Link>
          </div>
          <div>
            <h3 className="text-2xl">Opening hours</h3>
            <dl className="mt-4 border-t-2 border-ink">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const h = salon.hours[d];
                return (
                  <div key={d} className="flex justify-between border-b border-ink/20 py-3 text-lg">
                    <dt>{days[d]}</dt>
                    <dd className={h ? "tabular-nums" : "text-soft"}>{h ? `${clock(h.open)} to ${clock(h.close)}` : "Closed"}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
