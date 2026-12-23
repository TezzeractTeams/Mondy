import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminUserIds, clerkConfigured } from "./config";
import { recordAccess, type AccessEvent } from "./store";

export type Visitor = { userId: string; sessionId: string; isAdmin: boolean };

/** The signed-in Clerk account, admin or not. Cached for the length of one render. */
export const currentVisitor = cache(async (): Promise<Visitor | null> => {
  if (!clerkConfigured()) return null;
  const { userId, sessionId } = await auth();
  return userId && sessionId ? { userId, sessionId, isAdmin: adminUserIds().includes(userId) } : null;
});

/** Call at the top of every admin page and server action that reads data. */
export async function requireAdmin(): Promise<Visitor> {
  const visitor = await currentVisitor();
  if (!visitor?.isAdmin) redirect("/admin/login");
  return visitor;
}

/** Email for showing in the log; the user id if Clerk cannot be asked. */
const nameOf = cache(async (userId: string) => {
  try {
    return (await currentUser())?.primaryEmailAddress?.emailAddress ?? userId;
  } catch {
    return userId;
  }
});

export async function logAccess(visitor: Visitor, event: AccessEvent, { detail, once }: { detail?: string; once?: boolean } = {}) {
  await recordAccess({ event, who: await nameOf(visitor.userId), session: visitor.sessionId, detail }, once);
}
