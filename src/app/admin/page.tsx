import type { Metadata } from "next";
import Link from "next/link";
import { getService, salon, team } from "@/config/salon";
import { bookingsOn, type Booking } from "@/lib/bookings";
import { adminConfigured, isAdmin } from "@/lib/session";
import { openingHours, worksOn } from "@/lib/slots";
import { addDays, clock, isDate, longDate, price, salonNow } from "@/lib/time";
import { changeStatus, removeBlock, signOut } from "./actions";
import { BlockForm, SignInForm } from "./forms";

export const metadata: Metadata = { title: "Salon", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  if (!(await isAdmin())) {
    return (
      <main className="on-ink grid min-h-svh place-items-center bg-ink p-6 text-paper">
        <div className="w-full max-w-sm">
          <h1 className="text-4xl">Tap<span className="text-ember">&amp;</span>Cut salon</h1>
          {adminConfigured() ? <SignInForm /> : (
            <p className="mt-5">Set ADMIN_PASSWORD and SESSION_SECRET in .env.local, then restart the site.</p>
          )}
          <Link href="/" className="link mt-6 inline-block">Back to the website</Link>
        </div>
      </main>
    );
  }

  const today = salonNow().date;
  const asked = (await searchParams).date;
  const date = asked && isDate(asked) ? asked : today;
  const all = await bookingsOn(date);
  const visits = all.filter((b) => b.status === "booked" || b.status === "done");
  const hours = openingHours(date);

  return (
    <main className="min-h-svh">
      <div className="on-ink bg-ink text-paper">
        <div className="wrap flex h-16 items-center justify-between">
          <Link href="/" className="font-display text-2xl font-semibold">Tap<span className="text-ember">&amp;</span>Cut</Link>
          <form action={signOut}><button className="link min-h-11">Sign out</button></form>
        </div>
      </div>
      <div className="wrap py-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl">{longDate(date)}</h1>
            <p className="mt-3 text-lg text-soft">
              {hours ? `Open ${clock(hours.open)} to ${clock(hours.close)}. ` : "Closed. "}
              {visits.length} {visits.length === 1 ? "visit" : "visits"}, {price(visits.reduce((n, b) => n + b.price, 0))} expected.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link className="choice px-4 py-2.5" href={`/admin?date=${addDays(date, -1)}`}>Previous</Link>
            <Link className="choice px-4 py-2.5" href="/admin">Today</Link>
            <Link className="choice px-4 py-2.5" href={`/admin?date=${addDays(date, 1)}`}>Next</Link>
            <form className="flex gap-2">
              <label className="sr-only" htmlFor="goto">Go to date</label>
              <input id="goto" key={date} type="date" name="date" defaultValue={date} className="field w-auto" />
              <button className="button">Go</button>
            </form>
          </div>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {team.map((s) => {
            const rows = all.filter((b) => b.stylistId === s.id);
            return (
              <section key={s.id} aria-label={s.name}>
                <h2 className="border-b-2 border-ink pb-3 text-2xl">
                  {s.name}{!worksOn(s, date) && <span className="font-sans text-base font-normal tracking-normal text-soft"> is off</span>}
                </h2>
                {rows.length ? <ul>{rows.map((b) => <Entry key={b.id} b={b} />)}</ul> : <p className="py-4 text-soft">Nothing booked.</p>}
              </section>
            );
          })}
        </div>

        <section className="mt-14 max-w-4xl rounded-lg bg-mist p-6">
          <h2 className="text-2xl">Block time</h2>
          <p className="mt-2">For breaks, holidays and walk-ins. Blocked time cannot be booked online.</p>
          <BlockForm key={date} date={date} open={clock(hours?.open ?? 540)} close={clock(hours?.close ?? 1080)} />
        </section>
        <p className="mt-6 text-soft">Times are shown in salon time ({salon.timeZone}).</p>
      </div>
    </main>
  );
}

function Entry({ b }: { b: Booking }) {
  const time = `${clock(b.start)} to ${clock(b.end)}`;
  if (b.status === "blocked") {
    return (
      <li className="border-b border-ink/20 py-4 text-soft">
        <p className="font-semibold tabular-nums">{time}</p>
        <p>{b.name}</p>
        <form action={removeBlock}>
          <input type="hidden" name="id" value={b.id} />
          <button className="link py-1.5">Remove block</button>
        </form>
      </li>
    );
  }
  const label = { booked: null, done: "Done", no_show: "No-show", cancelled: "Cancelled" }[b.status];
  const inactive = b.status === "cancelled" || b.status === "no_show";
  return (
    <li className={`border-b border-ink/20 py-4 ${inactive ? "text-soft" : ""}`}>
      <p className={`font-semibold tabular-nums ${inactive ? "line-through" : ""}`}>{time}</p>
      <p className="text-lg font-semibold">{b.name}</p>
      <p>{getService(b.serviceId)?.name ?? b.serviceId}, {price(b.price)}</p>
      <p><a className="link" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>{b.phone}</a></p>
      <p className="break-all"><a className="link" href={`mailto:${b.email}`}>{b.email}</a></p>
      {b.note && <p className="mt-2 break-words rounded bg-mist p-2 text-ink">{b.note}</p>}
      {label && <p className="mt-1 font-semibold">{label}</p>}
      {b.status === "booked" && (
        <form action={changeStatus} className="mt-1 flex flex-wrap gap-x-4">
          <input type="hidden" name="id" value={b.id} />
          <button name="status" value="done" className="link py-1.5 font-semibold">Done</button>
          <button name="status" value="no_show" className="link py-1.5">No-show</button>
          <button name="status" value="cancelled" className="link py-1.5">Cancel</button>
        </form>
      )}
    </li>
  );
}
