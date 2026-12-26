/**
 * Everything specific to the salon lives in this file.
 * The contact details, prices, hours and team below are SAMPLES: replace them
 * with the real ones before the site goes live.
 */

export type Service = {
  id: string;
  group: "Cut" | "Colour" | "Finish";
  name: string;
  note: string;
  minutes: number;
  price: number;
  /** Price depends on hair length or thickness, shown as "from". */
  from?: boolean;
};

export type Stylist = {
  id: string;
  name: string;
  role: string;
  about: string;
  /** Hair shade used for this stylist's swatch. */
  swatch: string;
  /** Service groups this stylist takes bookings for. */
  does: Service["group"][];
  /** Weekdays off, 0 = Sunday. */
  daysOff: number[];
};

export const salon = {
  name: "Tap&Cut",
  timeZone: "Europe/Berlin",
  locale: "en-GB",
  currency: "EUR",
  address: ["Sample Street 1", "10115 Berlin"],
  phone: "+49 30 0000000",
  email: "hello@example.com",
  /** Opening hours by weekday, 0 = Sunday. Minutes from midnight, null = closed. */
  hours: [
    null,
    null,
    { open: 9 * 60, close: 19 * 60 },
    { open: 9 * 60, close: 19 * 60 },
    { open: 10 * 60, close: 21 * 60 },
    { open: 9 * 60, close: 19 * 60 },
    { open: 9 * 60, close: 17 * 60 },
  ] as ({ open: number; close: number } | null)[],
  /** One-off closed days, YYYY-MM-DD. */
  closedDates: ["2026-12-31", "2027-01-01"] as string[],
  /** Gap between offered start times. */
  slotMinutes: 15,
  /** How soon someone can book online. */
  leadMinutes: 60,
  /** How far ahead the calendar opens. */
  daysAhead: 42,
  /** Online changes and cancellations close this long before the visit. */
  changeCutoffHours: 12,
  /** Upcoming online bookings allowed per email address. */
  maxUpcomingPerEmail: 4,
} as const;

export const services: Service[] = [
  { id: "cut-short", group: "Cut", name: "Short cut", note: "Above the ear to the jaw. Wash and style included.", minutes: 45, price: 45 },
  { id: "cut-long", group: "Cut", name: "Long cut", note: "Past the jaw. Wash and blow-dry included.", minutes: 60, price: 65 },
  { id: "cut-curly", group: "Cut", name: "Curl cut", note: "Cut dry, curl by curl, then washed and diffused.", minutes: 75, price: 80 },
  { id: "fringe", group: "Cut", name: "Fringe trim", note: "Quick tidy between cuts.", minutes: 15, price: 12 },
  { id: "colour-roots", group: "Colour", name: "Root colour", note: "Regrowth only, up to 3 cm.", minutes: 90, price: 70 },
  { id: "colour-full", group: "Colour", name: "All-over colour", note: "One shade, roots to ends.", minutes: 120, price: 110, from: true },
  { id: "balayage", group: "Colour", name: "Balayage", note: "Hand-painted lightening with toner and blow-dry.", minutes: 180, price: 190, from: true },
  { id: "blow-dry", group: "Finish", name: "Wash and blow-dry", note: "Smooth, full or undone.", minutes: 45, price: 38 },
  { id: "treatment", group: "Finish", name: "Repair treatment", note: "Deep conditioning for dry or lightened hair.", minutes: 30, price: 30 },
  { id: "event", group: "Finish", name: "Event styling", note: "Pinned, braided or waved. Come with dry hair.", minutes: 75, price: 85 },
];

export const team: Stylist[] = [
  { id: "mira", name: "Mira", role: "Cuts and curls", about: "Works dry, so the shape you see is the shape you keep.", swatch: "#2b1710", does: ["Cut", "Finish"], daysOff: [2] },
  { id: "jonas", name: "Jonas", role: "Short hair", about: "Crops, tapers and grow-outs that behave at every stage.", swatch: "#a06a35", does: ["Cut", "Finish"], daysOff: [6] },
  { id: "lena", name: "Lena", role: "Colour", about: "Balayage and coppers, planned around how often you want to come back.", swatch: "#b5401a", does: ["Colour", "Cut", "Finish"], daysOff: [3] },
  { id: "sami", name: "Sami", role: "Colour and long cuts", about: "Soft blondes and long layers, with an eye on hair health.", swatch: "#d8b98a", does: ["Colour", "Cut", "Finish"], daysOff: [4] },
];

export const getService = (id: string) => services.find((s) => s.id === id);
export const getStylist = (id: string) => team.find((s) => s.id === id);
