import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "mondy_admin";
const SESSION_SECONDS = 60 * 60 * 12;
export const MIN_PASSWORD_LENGTH = 16;

/** Returns null (dashboard stays locked) when the password is unset or too short. */
export function getAdminPassword(): string | null {
  const value = process.env.ADMIN_DASHBOARD_PASSWORD?.trim();
  return value && value.length >= MIN_PASSWORD_LENGTH ? value : null;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest();

export function passwordMatches(input: string): boolean {
  const expected = getAdminPassword();
  return expected !== null && timingSafeEqual(sha256(input), sha256(expected));
}

/** Keyed by the password, so changing it signs everyone out. */
const sign = (expires: string, password: string) =>
  createHmac("sha256", password).update(`admin-session:${expires}`).digest("hex");

export async function createSession(): Promise<void> {
  const password = getAdminPassword();
  if (!password) return;
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires, password)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).set(COOKIE, "", { path: "/admin", maxAge: 0 });
}

export async function isSignedIn(): Promise<boolean> {
  const password = getAdminPassword();
  const value = (await cookies()).get(COOKIE)?.value;
  if (!password || !value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || Number(expires) < Date.now() / 1000) return false;
  return timingSafeEqual(sha256(signature), sha256(sign(expires, password)));
}

/** Call at the top of every admin page and server action that reads data. */
export async function requireAdmin(): Promise<void> {
  if (!(await isSignedIn())) redirect("/admin/login");
}
