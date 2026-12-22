"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createSession, destroySession, passwordMatches, requireAdmin } from "@/lib/admin/auth";
import { listUsers, type UserFilters, type UserPage } from "@/lib/admin/users";

const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 8;
/** Per server instance only; the long minimum password length is the main defence. */
const failures = new Map<string, { count: number; reset: number }>();

export async function login(_: string, form: FormData): Promise<string> {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const entry = failures.get(ip);
  if (entry && entry.reset > Date.now() && entry.count >= MAX_FAILURES) {
    return "Too many attempts. Try again in 15 minutes.";
  }

  const password = form.get("password");
  if (typeof password !== "string" || !passwordMatches(password)) {
    const active = entry && entry.reset > Date.now() ? entry : { count: 0, reset: Date.now() + WINDOW_MS };
    failures.set(ip, { ...active, count: active.count + 1 });
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return "Incorrect password.";
  }

  failures.delete(ip);
  await createSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

/** A server action rather than a query string, so searched emails stay out of URLs and logs. */
export async function searchUsers(filters: UserFilters, page: number): Promise<UserPage> {
  await requireAdmin();
  return listUsers(
    {
      search: String(filters.search),
      plan: String(filters.plan),
      platform: String(filters.platform),
      joined: String(filters.joined),
      joinedFrom: String(filters.joinedFrom),
      joinedTo: String(filters.joinedTo),
      activity: String(filters.activity),
      sort: String(filters.sort),
    },
    Number(page),
  );
}
