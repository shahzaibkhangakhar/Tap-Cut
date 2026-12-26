"use client";

import { useActionState } from "react";
import { team } from "@/config/salon";
import { addBlock, signIn } from "./actions";

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="mt-6 grid gap-3">
      <label htmlFor="password" className="font-medium">Password</label>
      <input id="password" name="password" type="password" autoComplete="current-password" required className="field" aria-invalid={Boolean(error)} />
      {error && <p role="alert" className="font-medium text-ember">{error}</p>}
      <button disabled={pending} className="min-h-12 rounded-md bg-ember font-semibold text-ink-deep hover:bg-paper">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function BlockForm({ date, open, close }: { date: string; open: string; close: string }) {
  const [error, action, pending] = useActionState(addBlock, null);
  return (
    <form action={action} className="mt-5">
      <input type="hidden" name="date" value={date} />
      <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr_1fr_2fr]">
        <label className="grid gap-1.5 font-medium">Stylist
          <select name="stylist" className="field font-normal">{team.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        </label>
        <label className="grid gap-1.5 font-medium">From<input type="time" name="from" defaultValue={open} required className="field font-normal" /></label>
        <label className="grid gap-1.5 font-medium">To<input type="time" name="to" defaultValue={close} required className="field font-normal" /></label>
        <label className="grid gap-1.5 font-medium">Reason<input name="reason" maxLength={80} className="field font-normal" /></label>
      </div>
      {error && <p role="alert" className="mt-4 font-medium text-[#8f1a10]">{error}</p>}
      <button className="button mt-5" disabled={pending}>{pending ? "Blocking…" : "Block time"}</button>
    </form>
  );
}
