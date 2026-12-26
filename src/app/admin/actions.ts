"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getStylist } from "@/config/salon";
import { blockTime, setStatus, unblockTime } from "@/lib/bookings";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/session";
import { isDate, parseClock } from "@/lib/time";

export async function signIn(_: string | null, form: FormData): Promise<string | null> {
  // Slows down password guessing.
  await new Promise((r) => setTimeout(r, 600));
  if (!passwordMatches(String(form.get("password") ?? ""))) return "That password is not right.";
  await startSession();
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin");
}

export async function changeStatus(form: FormData) {
  await requireAdmin();
  const status = form.get("status");
  if (status === "done" || status === "no_show" || status === "cancelled") {
    await setStatus(Number(form.get("id")), status);
  }
  revalidatePath("/admin");
}

export async function addBlock(_: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const stylistId = String(form.get("stylist"));
  const date = String(form.get("date"));
  const from = parseClock(String(form.get("from")));
  const to = parseClock(String(form.get("to")));
  if (!getStylist(stylistId) || !isDate(date) || from === null || to === null || to <= from) {
    return "The end time must be after the start time.";
  }
  const reason = String(form.get("reason") ?? "").trim().slice(0, 80) || "Blocked";
  if (!(await blockTime(stylistId, date, from, to, reason))) {
    return "That overlaps an appointment. Cancel or move it first.";
  }
  revalidatePath("/admin");
  return null;
}

export async function removeBlock(form: FormData) {
  await requireAdmin();
  await unblockTime(Number(form.get("id")));
  revalidatePath("/admin");
}
