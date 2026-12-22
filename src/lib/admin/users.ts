import "server-only";
import type { Document } from "mongodb";
import { getDb } from "./db";

export const PAGE_SIZE = 25;
export const PLANS = ["free_trial", "pro", "enterprise"];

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

export async function listUsers(search: string, plan: string, page: number): Promise<UserPage> {
  const db = await getDb();
  const match: Document = {};
  if (PLANS.includes(plan)) match.plan_tier = plan;
  const term = search.trim().slice(0, 100);
  if (term) {
    const regex = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    match.$or = [{ email: regex }, { display_name: regex }, { username: regex }];
  }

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
        { $sort: { createdAt: -1 } },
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
