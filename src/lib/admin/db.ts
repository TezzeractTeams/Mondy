import "server-only";
import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as unknown as { adminMongo?: Promise<MongoClient> };

/** Use a database user that only has the `read` role (see docs/admin-dashboard.md). */
export async function getDb(): Promise<Db> {
  const uri = process.env.ADMIN_MONGODB_URI?.trim();
  if (!uri) throw new Error("ADMIN_MONGODB_URI is not set");

  globalForMongo.adminMongo ??= new MongoClient(uri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 8000,
    readPreference: "secondaryPreferred",
  })
    .connect()
    .catch((error) => {
      globalForMongo.adminMongo = undefined;
      throw error;
    });

  const client = await globalForMongo.adminMongo;
  return client.db(process.env.ADMIN_MONGODB_DB?.trim() || undefined);
}
