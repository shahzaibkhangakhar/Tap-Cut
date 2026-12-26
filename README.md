# Tap&Cut

Website and online booking for a hair salon. Next.js 16, React 19, TypeScript 7, Tailwind CSS 4, Three.js (React Three Fiber) and libSQL.

## Run it

    npm install
    npm run dev        # http://localhost:3000
    npm test           # booking rules
    npm run build && npm start

On a new machine, copy `.env.example` to `.env.local` and fill in `ADMIN_PASSWORD` and `SESSION_SECRET`.

## Before going live

1. Replace the sample address, phone, email, prices, hours, closed days and team in `src/config/salon.ts`.
2. Choose a new `ADMIN_PASSWORD` and `SESSION_SECRET`, and set `SITE_URL` to the real https address.
3. Database: a server with a disk can keep the default file, `data/tapandcut.db` (back it up). Serverless hosts such as Vercel need a hosted libSQL database in `DATABASE_URL`.
4. Optional: set `RESEND_API_KEY` and `EMAIL_FROM` to send confirmation emails.
5. Add the legal pages your country requires, such as a privacy notice. The site stores names, emails and phone numbers.

## Where things are

- `src/config/salon.ts`: everything about the salon
- `src/config/shades.ts`: hair colours
- `src/components/three/`: 3D hair, scissors and scenes
- `src/lib/slots.ts`, `src/lib/bookings.ts`: availability and booking rules
- `/book`: booking, `/booking/<token>`: client's own visit, `/admin`: salon dashboard
