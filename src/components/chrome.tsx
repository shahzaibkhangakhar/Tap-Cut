import Link from "next/link";
import { salon } from "@/config/salon";

export function Header() {
  return (
    <header className="on-ink sticky top-0 z-30 bg-ink text-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-paper focus:p-2 focus:text-ink">
        Skip to content
      </a>
      <div className="wrap flex h-16 items-center gap-8">
        <Link href="/" className="font-display text-2xl font-semibold tracking-tight">
          Tap<span className="text-ember">&amp;</span>Cut
        </Link>
        <nav aria-label="Main" className="ml-auto hidden gap-7 md:flex">
          <Link className="hover:underline underline-offset-8" href="/#prices">Prices</Link>
          <Link className="hover:underline underline-offset-8" href="/#studio">Try a look</Link>
          <Link className="hover:underline underline-offset-8" href="/#team">Team</Link>
          <Link className="hover:underline underline-offset-8" href="/#visit">Visit</Link>
        </nav>
        <Link href="/book" className="ml-auto rounded-md bg-ember px-4 py-2 font-semibold text-ink-deep transition-colors hover:bg-paper md:ml-0">
          Book
        </Link>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="on-ink bg-ink-deep text-paper">
      <div className="wrap flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-xl font-semibold">Tap<span className="text-ember">&amp;</span>Cut</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <a className="link" href={`tel:${salon.phone.replace(/\s/g, "")}`}>{salon.phone}</a>
          <a className="link" href={`mailto:${salon.email}`}>{salon.email}</a>
          <Link className="link" href="/admin">Salon login</Link>
        </div>
      </div>
    </footer>
  );
}
