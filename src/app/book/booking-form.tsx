"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { DayTimePicker, type When } from "@/components/day-time-picker";
import { getService, getStylist, salon, services } from "@/config/salon";
import { stylistsFor } from "@/lib/slots";
import { clock, duration, longDate, price } from "@/lib/time";
import { book, type BookResult } from "./actions";

const groups = ["Cut", "Colour", "Finish"] as const;
type Step = 1 | 2 | 3 | 4;

export function BookingForm(props: { today: string; initialService: string; initialStylist?: string }) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(props.initialService);
  // undefined = not chosen yet, "" = any stylist
  const [stylistId, setStylistId] = useState<string | undefined>(() => {
    const service = getService(props.initialService);
    const known = getStylist(props.initialStylist ?? "");
    return known && (!service || known.does.includes(service.group)) ? known.id : undefined;
  });
  const [when, setWhen] = useState<When | null>(null);
  const [step, setStep] = useState<Step>(!serviceId ? 1 : stylistId === undefined ? 2 : 3);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState<Extract<BookResult, { ok: false }> | null>(null);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const service = getService(serviceId);
  const stylist = getStylist(stylistId ?? "");
  const stylistName = stylistId === "" ? "Any stylist" : stylist?.name;

  // Take keyboard and screen reader users along to the step that just opened.
  useEffect(() => {
    if (moved.current) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    }
    moved.current = true;
  }, [step]);

  const chooseService = (id: string) => {
    const next = getService(id)!;
    const keep = stylistId === "" || Boolean(stylist?.does.includes(next.group));
    setServiceId(id);
    if (!keep) setStylistId(undefined);
    setWhen(null);
    setError(null);
    setStep(keep ? 3 : 2);
  };
  const chooseStylist = (id: string) => {
    if (id !== stylistId) setWhen(null);
    setStylistId(id);
    setError(null);
    setStep(3);
  };

  const submit = (form: FormData) => {
    if (!when || stylistId === undefined) return;
    const text = (k: string) => String(form.get(k) ?? "");
    startTransition(async () => {
      try {
        const result = await book({
          serviceId, stylistId, ...when,
          name: text("name"), email: text("email"), phone: text("phone"), note: text("note"), website: text("website"),
        });
        if (result.ok) {
          router.push(`/booking/${result.token}?new=1`);
          return;
        }
        setError(result);
        if (result.taken) {
          setWhen(null);
          setRefresh((n) => n + 1);
          setStep(3);
        } else {
          const first = Object.keys(result.fields ?? {})[0];
          if (first) document.getElementById(first)?.focus();
        }
      } catch {
        setError({ ok: false, message: "The booking did not go through. Check your connection and try again." });
      }
    });
  };

  const stepProps = (n: Step, ready: boolean, title: string, answer?: string) => ({
    n, title, answer, open: step === n, ready, heading, onOpen: () => setStep(n),
  });

  return (
    <div className="mt-10 grid items-start gap-x-16 gap-y-10 lg:grid-cols-[1fr_22rem]">
      <ol className="border-t-2 border-ink">
        <Section {...stepProps(1, true, "Service", service?.name)}>
          <div className="grid gap-8">
            {groups.map((g) => (
              <div key={g} role="group" aria-label={g}>
                <h3 className="mb-3 text-xl">{g}</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {services.filter((s) => s.group === g).map((s) => (
                    <button key={s.id} type="button" className="choice p-4" aria-pressed={s.id === serviceId} onClick={() => chooseService(s.id)}>
                      <span className="flex justify-between gap-4 font-semibold">
                        <span>{s.name}</span>
                        <span className="whitespace-nowrap">{s.from && "from "}{price(s.price)}</span>
                      </span>
                      <span className="mt-1 block opacity-80">{duration(s.minutes)}. {s.note}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section {...stepProps(2, Boolean(service), "Stylist", stylistName)}>
          {service && (
            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" className="choice p-4" aria-pressed={stylistId === ""} onClick={() => chooseStylist("")}>
                <span className="font-semibold">Any stylist</span>
                <span className="mt-1 block opacity-80">Shows the most free times.</span>
              </button>
              {stylistsFor(service).map((s) => (
                <button key={s.id} type="button" className="choice p-4" aria-pressed={stylistId === s.id} onClick={() => chooseStylist(s.id)}>
                  <span className="font-semibold">{s.name}</span>
                  <span className="mt-1 block opacity-80">{s.role}</span>
                </button>
              ))}
            </div>
          )}
        </Section>

        <Section
          {...stepProps(3, Boolean(service) && stylistId !== undefined, "Day and time", when ? `${longDate(when.date)}, ${clock(when.start)}` : undefined)}
        >
          {service && stylistId !== undefined && (
            <>
              {error?.taken && <Alert>{error.message}</Alert>}
              <DayTimePicker
                key={`${serviceId}-${stylistId}`}
                serviceId={serviceId}
                stylistId={stylistId}
                today={props.today}
                value={when}
                refresh={refresh}
                onChange={(w) => {
                  setWhen(w);
                  if (w) {
                    setError(null);
                    setStep(4);
                  }
                }}
              />
            </>
          )}
        </Section>

        <Section {...stepProps(4, Boolean(when), "Your details")}>
          {/* onSubmit keeps what was typed if something needs fixing. */}
          <form
            noValidate
            className="grid max-w-xl gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              submit(new FormData(e.currentTarget));
            }}
          >
            {error && !error.taken && <Alert>{error.message}</Alert>}
            <Field name="name" label="Name" autoComplete="name" error={error?.fields?.name} />
            <Field name="email" label="Email" type="email" autoComplete="email" error={error?.fields?.email} />
            <Field name="phone" label="Phone" type="tel" autoComplete="tel" error={error?.fields?.phone} />
            <Field name="note" label="Note for your stylist (optional)" multiline error={error?.fields?.note} />
            <div className="hidden" aria-hidden="true">
              <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
            </div>
            <button className="button w-full sm:w-fit" disabled={pending}>
              {pending ? "Booking…" : "Confirm booking"}
            </button>
            <p className="text-soft">You pay at the salon. Move or cancel online up to {salon.changeCutoffHours} hours before.</p>
          </form>
        </Section>
      </ol>

      <aside aria-label="Your visit" className="hidden rounded-lg bg-mist p-6 lg:sticky lg:top-24 lg:block">
        <h2 className="text-2xl">Your visit</h2>
        {service ? (
          <dl className="mt-5 grid gap-4">
            <Row term="Service">{service.name}</Row>
            {stylistName && <Row term="Stylist">{stylistName}</Row>}
            {when && <Row term="When">{longDate(when.date)}<br />{clock(when.start)} to {clock(when.start + service.minutes)}</Row>}
            <Row term="Takes">{duration(service.minutes)}</Row>
            <div className="border-t border-ink/25 pt-4">
              <Row term={service.from ? "Price from" : "Price"}><span className="font-display text-3xl">{price(service.price)}</span></Row>
            </div>
          </dl>
        ) : (
          <p className="mt-3">Choose a service to see the time and price here.</p>
        )}
      </aside>
    </div>
  );
}

function Section(props: {
  n: Step; title: string; answer?: string; open: boolean; ready: boolean;
  heading: React.RefObject<HTMLHeadingElement | null>; onOpen: () => void; children: ReactNode;
}) {
  const { n, title, answer, open, ready, heading, onOpen, children } = props;
  return (
    <li className="border-b border-ink/25 py-6">
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4">
          <h2 ref={open ? heading : undefined} tabIndex={-1} className={`scroll-mt-24 text-2xl outline-none ${ready ? "" : "text-soft"}`}>
            {n}. {title}
          </h2>
          {!open && answer && <p className="text-lg">{answer}</p>}
        </div>
        {!open && ready && (
          <button type="button" className="link min-h-11 font-semibold" onClick={onOpen} aria-label={`${answer ? "Change" : "Choose"} ${title.toLowerCase()}`}>
            {answer ? "Change" : "Choose"}
          </button>
        )}
      </div>
      {/* Details stay mounted so typed text survives going back a step. */}
      <div hidden={!open} className="mt-6">{(open || n === 4) && children}</div>
    </li>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-soft">{term}</dt>
      <dd className="text-lg font-semibold">{children}</dd>
    </div>
  );
}

function Alert({ children }: { children: ReactNode }) {
  return <p role="alert" className="mb-5 rounded-md bg-[#fbe3dc] p-4 font-medium text-[#7d1d10]">{children}</p>;
}

function Field(props: { name: string; label: string; type?: string; autoComplete?: string; multiline?: boolean; error?: string }) {
  const { name, label, error, multiline, ...rest } = props;
  const shared = { id: name, name, className: "field", "aria-invalid": Boolean(error), "aria-describedby": error ? `${name}-error` : undefined };
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block font-medium">{label}</label>
      {multiline ? <textarea {...shared} rows={3} maxLength={500} /> : <input {...shared} {...rest} />}
      {error && <p id={`${name}-error`} className="mt-1.5 font-medium text-[#a11d12]">{error}</p>}
    </div>
  );
}
