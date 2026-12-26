"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancel, move, type ChangeResult } from "@/app/book/actions";
import { DayTimePicker, type When } from "@/components/day-time-picker";
import { salon } from "@/config/salon";
import { clock, longDate } from "@/lib/time";

type Props = { token: string; serviceId: string; stylistId: string; today: string; changeable: boolean };

export function ManageBooking({ token, serviceId, stylistId, today, changeable }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "move" | "cancel">("idle");
  const [when, setWhen] = useState<When | null>(null);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [pending, startTransition] = useTransition();

  const send = (action: () => Promise<ChangeResult>) =>
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          setMode("idle");
          setMessage("");
          router.replace(`/booking/${token}`);
          router.refresh();
        } else {
          setMessage(result.message ?? "");
          setWhen(null);
          setRefresh((n) => n + 1);
        }
      } catch {
        setMessage("That did not go through. Check your connection and try again.");
      }
    });

  if (!changeable) {
    return (
      <p className="mt-8 max-w-lg text-lg">
        Your visit is less than {salon.changeCutoffHours} hours away. To change it, call{" "}
        <a className="link" href={`tel:${salon.phone.replace(/\s/g, "")}`}>{salon.phone}</a>.
      </p>
    );
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="button button-quiet" aria-expanded={mode === "move"} onClick={() => setMode(mode === "move" ? "idle" : "move")}>Move visit</button>
        <button type="button" className="button button-quiet" aria-expanded={mode === "cancel"} onClick={() => setMode(mode === "cancel" ? "idle" : "cancel")}>Cancel visit</button>
      </div>
      {message && <p role="alert" className="mt-5 rounded-md bg-[#fbe3dc] p-4 font-medium text-[#7d1d10]">{message}</p>}
      {mode === "move" && (
        <div className="mt-8 max-w-2xl">
          <DayTimePicker serviceId={serviceId} stylistId={stylistId} today={today} value={when} onChange={setWhen} moving={token} refresh={refresh} />
          <button type="button" className="button" disabled={!when || pending} onClick={() => when && send(() => move(token, when.date, when.start))}>
            {pending ? "Moving…" : when ? `Move to ${longDate(when.date)}, ${clock(when.start)}` : "Pick a new time"}
          </button>
        </div>
      )}
      {mode === "cancel" && (
        <div className="mt-6 max-w-lg">
          <p className="text-lg">Cancel this visit? The time goes back to other clients straight away.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="button" disabled={pending} onClick={() => send(() => cancel(token))}>{pending ? "Cancelling…" : "Yes, cancel it"}</button>
            <button type="button" className="button button-quiet" onClick={() => setMode("idle")}>Keep it</button>
          </div>
        </div>
      )}
    </div>
  );
}
