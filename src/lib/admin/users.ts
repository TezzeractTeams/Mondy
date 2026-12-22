import "server-only";
import type { Db, Document } from "mongodb";
import { getDb } from "./db";
import { parseStamp } from "./range";

export const PAGE_SIZE = 25;
const PLANS = ["free_trial", "pro", "enterprise"];
const PLATFORMS = ["linkedin", "twitter", "threads", "facebook"];
const JOINED_DAYS = ["7", "30", "90", "365"];
const SORTS: Record<string, Document> = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  most_credits: { credit_balance: -1, _id: -1 },
  fewest_credits: { credit_balance: 1, _id: 1 },
};

export type UserFilters = {
  search: string;
  plan: string;
  platform: string;
  joined: string;
  /** `datetime-local` values in UTC, used when `joined` is "custom". */
  joinedFrom: string;
  joinedTo: string;
  activity: string;
  sort: string;
};

export type UserRow = {
  id: string;
  email: string;
  name: string;
  username: string;
  plan: string;
  credits: number;
  joined: string;
  lastActivity: string;
  threads: number;
  posts: number;
  published: number;
  voiceNotes: number;
  platforms: string;
};

export type UserPage = { rows: UserRow[]; total: number; page: number };

const day = (value: unknown) => (value instanceof Date ? value.toISOString().slice(0, 10) : "");

/** Ids of users with at least one matching document in any of the collections. */
async function userIds(db: Db, collections: string[], match: Document): Promise<unknown[]> {
  const results = await Promise.all(
    collections.map((name) => db.collection(name).aggregate([{ $match: match }, { $group: { _id: "$user_id" } }]).toArray()),
  );
  return results.flat().map((r) => r._id);
}

async function buildMatch(db: Db, { search, plan, platform, joined, joinedFrom, joinedTo, activity }: UserFilters): Promise<Document> {
  const match: Document = {};
  const and: Document[] = [];
  if (PLANS.includes(plan)) match.plan_tier = plan;
  if (JOINED_DAYS.includes(joined)) match.createdAt = { $gte: new Date(Date.now() - Number(joined) * 86_400_000) };

  if (joined === "custom") {
    // Either end may be left open. The end minute is included.
    const from = parseStamp(joinedFrom);
    const to = parseStamp(joinedTo);
    if (from || to) {
      match.createdAt = { ...(from && { $gte: from }), ...(to && { $lt: new Date(to.getTime() + 60_000) }) };
    }
  }

  if (PLATFORMS.includes(platform)) {
    and.push({ _id: { $in: await userIds(db, ["platformconnections"], { platform, connection_status: "active" }) } });
  }

  const content = ["threads", "posts", "voicenotes"];
  const recent = { updatedAt: { $gte: new Date(Date.now() - 30 * 86_400_000) } };
  if (activity === "active") and.push({ _id: { $in: await userIds(db, content, recent) } });
  if (activity === "inactive") and.push({ _id: { $nin: await userIds(db, content, recent) } });
  if (activity === "never") and.push({ _id: { $nin: await userIds(db, content, {}) } });
  if (activity === "published") and.push({ _id: { $in: await userIds(db, ["posts"], { status: "published" }) } });
  if (activity === "no_credits") match.credit_balance = { $lte: 0 };

  const term = search.trim().slice(0, 100);
  if (term) {
    const regex = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    match.$or = [{ email: regex }, { display_name: regex }, { username: regex }];
  }
  if (and.length) match.$and = and;
  return match;
}

export async function listUsers(filters: UserFilters, page: number): Promise<UserPage> {
  const db = await getDb();
  const match = await buildMatch(db, filters);
  const sort = Object.hasOwn(SORTS, filters.sort) ? SORTS[filters.sort] : SORTS.newest;

  const related = (from: string, pipeline: Document[]) => ({
    $lookup: { from, localField: "_id", foreignField: "user_id", pipeline, as: from },
  });
  const counts = [{ $group: { _id: null, n: { $sum: 1 }, last: { $max: "$updatedAt" } } }];
  const current = Math.max(1, Math.floor(page) || 1);
  const users = db.collection("users");

  const [total, docs] = await Promise.all([
    users.countDocuments(match),
    users
      .aggregate([
        { $match: match },
        { $sort: sort },
        { $skip: (current - 1) * PAGE_SIZE },
        { $limit: PAGE_SIZE },
        // Allow-list: never read password hashes, notes or content.
        { $project: { email: 1, display_name: 1, username: 1, plan_tier: 1, credit_balance: 1, createdAt: 1 } },
        related("threads", counts),
        related("posts", [
          {
            $group: {
              _id: null,
              n: { $sum: 1 },
              last: { $max: "$updatedAt" },
              published: { $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] } },
            },
          },
        ]),
        related("voicenotes", counts),
        related("platformconnections", [
          { $match: { connection_status: "active" } },
          { $project: { _id: 0, platform: 1 } },
        ]),
      ])
      .toArray(),
  ]);

  return {
    total,
    page: current,
    rows: docs.map((u) => {
      const last = [u.threads[0]?.last, u.posts[0]?.last, u.voicenotes[0]?.last]
        .filter((d): d is Date => d instanceof Date)
        .sort((a, b) => b.getTime() - a.getTime())[0];
      return {
        id: String(u._id),
        email: u.email ?? "",
        name: u.display_name ?? "",
        username: u.username ?? "",
        plan: u.plan_tier ?? "",
        credits: u.credit_balance ?? 0,
        joined: day(u.createdAt),
        lastActivity: day(last),
        threads: u.threads[0]?.n ?? 0,
        posts: u.posts[0]?.n ?? 0,
        published: u.posts[0]?.published ?? 0,
        voiceNotes: u.voicenotes[0]?.n ?? 0,
        platforms: [...new Set(u.platformconnections.map((p: Document) => p.platform))].join(", "),
      };
    }),
  };
}
