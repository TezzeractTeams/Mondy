import "server-only";
import { ObjectId, type Document } from "mongodb";
import { getDb } from "./db";
import { bucketFormat, bucketKeys, type Range } from "./range";
import type { Count, Point } from "./stats";

const time = (value: unknown) => (value instanceof Date ? value.toISOString().slice(0, 16).replace("T", " ") : "");

/** Metadata and counts for one user. Never reads post text, transcripts or tokens. */
export async function getUserProfile(id: string, range: Range) {
  if (!ObjectId.isValid(id)) return null;
  const db = await getDb();
  const _id = new ObjectId(id);

  const user = await db.collection("users").findOne(
    { _id },
    {
      projection: {
        email: 1, display_name: 1, username: 1, plan_tier: 1, credit_balance: 1, pro_product_id: 1,
        pro_expires_at: 1, is_active: 1, createdAt: 1, clerk_user_id: 1, organization_id: 1,
      },
    },
  );
  if (!user) return null;

  const now = new Date();
  const mine = { user_id: _id };

  const agg = (name: string, pipeline: Document[]) =>
    db.collection(name).aggregate(pipeline, { maxTimeMS: 20_000 }).toArray();

  const groupBy = async (name: string, field: string, match: Document = {}): Promise<Count[]> => {
    const rows = await agg(name, [
      { $match: { ...mine, ...match } },
      { $group: { _id: `$${field}`, value: { $sum: 1 } } },
      { $sort: { value: -1 } },
    ]);
    return rows.map((r) => ({ label: String(r._id ?? "none"), value: r.value }));
  };

  const series = async (name: string, field: string): Promise<Point[]> => {
    const rows = await agg(name, [
      { $match: { ...mine, [field]: { $gte: range.from, $lt: range.to } } },
      { $group: { _id: { $dateToString: { format: bucketFormat(range), date: `$${field}` } }, value: { $sum: 1 } } },
    ]);
    const byDay = new Map(rows.map((r) => [r._id as string, r.value as number]));
    return bucketKeys(range).map((date) => ({ date, value: byDay.get(date) ?? 0 }));
  };

  const [
    threads, posts, published, voice, tokens, threadTypes, postStatus, postPlatforms, tones,
    threadSeries, postSeries, publishedSeries, connections, recentPosts, billing, organization, lastDates,
  ] = await Promise.all([
    db.collection("threads").countDocuments(mine),
    db.collection("posts").countDocuments(mine),
    db.collection("posts").countDocuments({ ...mine, status: "published" }),
    agg("voicenotes", [
      { $match: mine },
      { $group: { _id: null, n: { $sum: 1 }, seconds: { $sum: "$duration_seconds" } } },
    ]),
    agg("threads", [
      { $match: mine },
      { $project: { "messages.tokens_used": 1, "messages.message_type": 1 } },
      { $unwind: "$messages" },
      { $group: { _id: "$messages.message_type", value: { $sum: "$messages.tokens_used" } } },
      { $match: { value: { $gt: 0 } } },
      { $sort: { value: -1 } },
    ]),
    groupBy("threads", "input_type"),
    groupBy("posts", "status"),
    groupBy("posts", "platform"),
    groupBy("posts", "tone_applied", { tone_applied: { $ne: null } }),
    series("threads", "createdAt"),
    series("posts", "createdAt"),
    series("posts", "published_at"),
    db.collection("platformconnections")
      .find(mine, { projection: { _id: 0, platform: 1, username: 1, display_name: 1, connection_status: 1, access_token_expires_at: 1, createdAt: 1 } })
      .toArray(),
    db.collection("posts")
      .find(mine, { projection: { _id: 0, createdAt: 1, platform: 1, status: 1, tone_applied: 1, scheduled_at: 1, published_at: 1, error_message: 1 } })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray(),
    user.clerk_user_id
      ? db.collection("billing_events")
          .find({ app_user_id: user.clerk_user_id }, { projection: { _id: 0, createdAt: 1, event_type: 1, product_id: 1, outcome: 1 } })
          .sort({ createdAt: -1 })
          .limit(20)
          .toArray()
      : [],
    user.organization_id
      ? db.collection("organizations").findOne({ _id: user.organization_id }, { projection: { name: 1 } })
      : null,
    Promise.all(
      ["threads", "posts", "voicenotes"].map((name) =>
        db.collection(name).findOne(mine, { sort: { updatedAt: -1 }, projection: { updatedAt: 1 } }),
      ),
    ),
  ]);

  const lastActivity = lastDates
    .map((d) => d?.updatedAt)
    .filter((d): d is Date => d instanceof Date)
    .sort((a, b) => b.getTime() - a.getTime())[0];

  return {
    email: String(user.email ?? ""),
    name: String(user.display_name ?? ""),
    details: [
      ["Username", user.username ? `@${user.username}` : "none"],
      ["Plan", String(user.plan_tier ?? "").replaceAll("_", " ")],
      ["Credit balance", user.credit_balance ?? 0],
      ["Pro product", user.pro_product_id ?? "none"],
      ["Pro expires (UTC)", time(user.pro_expires_at) || "none"],
      ["Organization", organization?.name ?? "none"],
      ["Account", user.is_active === false ? "inactive" : "active"],
      ["Joined (UTC)", time(user.createdAt)],
      ["Last activity (UTC)", time(lastActivity) || "never"],
    ] as [string, string | number][],
    threads,
    posts,
    published,
    voiceNotes: (voice[0]?.n as number) ?? 0,
    voiceMinutes: Math.round((voice[0]?.seconds ?? 0) / 60),
    tokens: tokens.map((r) => ({ label: String(r._id), value: r.value as number })),
    threadTypes, postStatus, postPlatforms, tones, threadSeries, postSeries, publishedSeries,
    connections: connections.map((c) => [
      String(c.platform),
      String(c.username ?? c.display_name ?? ""),
      c.connection_status === "pending_page_selection"
        ? "setup unfinished"
        : c.access_token_expires_at && c.access_token_expires_at < now ? "expired" : "connected",
      time(c.createdAt),
    ]),
    recentPosts: recentPosts.map((p) => [
      time(p.createdAt), String(p.platform), String(p.status), String(p.tone_applied ?? ""),
      time(p.scheduled_at), time(p.published_at), String(p.error_message ?? "").slice(0, 160),
    ]),
    billing: billing.map((b) => [time(b.createdAt), String(b.event_type), String(b.product_id ?? ""), String(b.outcome)]),
  };
}
