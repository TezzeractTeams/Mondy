import "server-only";
import { MongoClient, type Db } from "mongodb";
import { headers } from "next/headers";

/**
 * The access log: the only thing the dashboard writes. It uses its own
 * connection, so the analytics user can stay read-only. Without
 * ADMIN_AUDIT_MONGODB_URI, events only reach the server log.
 */
const DATABASE = "mondy_admin";
const KEEP_LOG_DAYS = 180;

export type AccessEvent = "sign_in" | "refused" | "sign_out" | "user_list" | "user_profile";
export type AccessEntry = { at: Date; event: AccessEvent; who: string; session: string; ip: string; browser: string; detail?: string };

const globalForStore = globalThis as unknown as { adminStore?: Promise<Db> };

export const storeConfigured = () => Boolean(process.env.ADMIN_AUDIT_MONGODB_URI?.trim());

async function connect(uri: string): Promise<Db> {
  const client = await new MongoClient(uri, { maxPoolSize: 3, serverSelectionTimeoutMS: 8000 }).connect();
  const db = client.db(DATABASE);
  // Mongo deletes old entries itself.
  await db.collection("access_log").createIndex({ at: 1 }, { expireAfterSeconds: KEEP_LOG_DAYS * 86_400 });
  return db;
}

function getStore(): Promise<Db> | null {
  const uri = process.env.ADMIN_AUDIT_MONGODB_URI?.trim();
  if (!uri) return null;
  globalForStore.adminStore ??= connect(uri).catch((error) => {
    globalForStore.adminStore = undefined;
    throw error;
  });
  return globalForStore.adminStore;
}

/**
 * A failed write is reported but never blocks the person using the dashboard.
 * With `once`, an event is stored a single time per session.
 */
export async function recordAccess(
  what: Pick<AccessEntry, "event" | "who" | "session" | "detail">,
  once = false,
): Promise<void> {
  const h = await headers();
  const entry: AccessEntry = {
    at: new Date(),
    ...what,
    ip: h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown",
    browser: (h.get("user-agent") ?? "unknown").slice(0, 300),
  };
  try {
    const log = (await getStore())?.collection<AccessEntry>("access_log");
    if (log && once) {
      const result = await log.updateOne({ event: entry.event, session: entry.session }, { $setOnInsert: entry }, { upsert: true });
      if (!result.upsertedCount) return;
    } else {
      await log?.insertOne({ ...entry });
    }
  } catch (error) {
    console.error("admin access log write failed", error instanceof Error ? error.name : "");
  }
  console.log("admin-access", JSON.stringify(entry));
}

export async function recentAccess(limit = 200): Promise<AccessEntry[]> {
  const db = await getStore();
  return db ? db.collection<AccessEntry>("access_log").find({}, { projection: { _id: 0 } }).sort({ at: -1 }).limit(limit).toArray() : [];
}
