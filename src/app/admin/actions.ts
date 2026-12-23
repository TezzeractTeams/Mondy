"use server";

import { currentVisitor, logAccess, requireAdmin } from "@/lib/admin/auth";
import { listUsers, type UserFilters, type UserPage } from "@/lib/admin/users";

export async function recordSignOut(): Promise<void> {
  const visitor = await currentVisitor();
  if (visitor) await logAccess(visitor, "sign_out");
}

/** A server action rather than a query string, so searched emails stay out of URLs and logs. */
export async function searchUsers(filters: UserFilters, page: number): Promise<UserPage> {
  const admin = await requireAdmin();
  // The search text is left out: it is often someone's email address.
  await logAccess(admin, "user_list", { detail: `page ${Number(page)}` });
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
