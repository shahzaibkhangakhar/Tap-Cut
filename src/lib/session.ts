import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "tapcut_admin";
const MAX_AGE = 60 * 60 * 12;

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// The password is part of the key, so changing it signs everyone out.
const sign = (value: string) =>
  createHmac("sha256", `${process.env.SESSION_SECRET}:${process.env.ADMIN_PASSWORD}`).update(value).digest("base64url");

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD && process.env.SESSION_SECRET);

export const passwordMatches = (value: string) => adminConfigured() && same(value, process.env.ADMIN_PASSWORD!);

export async function startSession() {
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.SITE_URL?.startsWith("https://") ?? false,
    path: "/admin",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value || !adminConfigured()) return false;
  const [expires, signature] = value.split(".");
  return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}
