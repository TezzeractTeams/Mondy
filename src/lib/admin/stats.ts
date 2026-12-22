import "server-only";
import type { Document } from "mongodb";
import { getDb } from "./db";

export type Count = { label: string; value: number };
export type Point = { date: string; value: number };

const DAY = 86_400_000;

export async function getStats(days: number) {
  const db = await getDb();
  const now = new Date();
  // Whole UTC days, including today.
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const since = new Date(today - (days - 1) * DAY);
  const previous = new Date(since.getTime() - days * DAY);

  const c = (name: string) => db.collection(name);
  const inRange = { $gte: since };

  const agg = (name: string, pipeline: Document[]) =>
    c(name).aggregate(pipeline, { allowDiskUse: true, maxTimeMS: 20_000 }).toArray();

  const groupBy = async (name: string, field: string, match: Document = {}): Promise<Count[]> => {
    const rows = await agg(name, [
      { $match: match },
      { $group: { _id: `$${field}`, value: { $sum: 1 } } },
      { $sort: { value: -1 } },
    ]);
    return rows.map((r) => ({ label: String(r._id ?? "none"), value: r.value }));
  };

  const series = async (name: string, field: string): Promise<Point[]> => {
    const rows = await agg(name, [
      { $match: { [field]: inRange } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: `$${field}` } }, value: { $sum: 1 } } },
    ]);
    const byDay = new Map(rows.map((r) => [r._id as string, r.value as number]));
    return Array.from({ length: days }, (_, i) => {
      const date = new Date(since.getTime() + i * DAY).toISOString().slice(0, 10);
      return { date, value: byDay.get(date) ?? 0 };
    });
  };

  /** Count created in this range and in the range of equal length before it. */
  const compare = async (name: string, field = "createdAt") => {
    const [current, before] = await Promise.all([
      c(name).countDocuments({ [field]: inRange }),
      c(name).countDocuments({ [field]: { $gte: previous, $lt: since } }),
    ]);
    return { current, before };
  };

  /** Distinct users who created a thread, post or voice note. */
  const activeUsers = async (from: Date, to?: Date) => {
    const match = { createdAt: to ? { $gte: from, $lt: to } : { $gte: from } };
    const [row] = await agg("threads", [
      { $match: match },
      { $project: { user_id: 1 } },
      { $unionWith: { coll: "posts", pipeline: [{ $match: match }, { $project: { user_id: 1 } }] } },
      { $unionWith: { coll: "voicenotes", pipeline: [{ $match: match }, { $project: { user_id: 1 } }] } },
      { $group: { _id: "$user_id" } },
      { $count: "n" },
    ]);
    return (row?.n as number) ?? 0;
  };

  /** How far users who signed up in this range have got. */
  const funnel = async (): Promise<Count[]> => {
    const has = (from: string, as: string, match: Document = {}) => ({
      $lookup: {
        from,
        localField: "_id",
        foreignField: "user_id",
        pipeline: [{ $match: match }, { $limit: 1 }, { $project: { _id: 1 } }],
        as,
      },
    });
    const sum = (field: string) => ({ $sum: { $min: [{ $size: `$${field}` }, 1] } });
    const [row] = await agg("users", [
      { $match: { createdAt: inRange } },
      { $project: { _id: 1 } },
      has("threads", "threads"),
      has("posts", "posts"),
      has("posts", "published", { status: "published" }),
      { $group: { _id: null, signed: { $sum: 1 }, threads: sum("threads"), posts: sum("posts"), published: sum("published") } },
    ]);
    return [
      { label: "Signed up", value: row?.signed ?? 0 },
      { label: "Started a thread", value: row?.threads ?? 0 },
      { label: "Generated a post", value: row?.posts ?? 0 },
      { label: "Published a post", value: row?.published ?? 0 },
    ];
  };

  const [
    totalUsers, signups, threads, posts, published, voiceNotes,
    active, activeBefore, plans, payingPro, outOfCredits, credits, deletedAccounts,
    signupSeries, threadSeries, postSeries, publishedSeries,
    activation, threadTypes, postStatus, postPlatforms, tones,
    overdue, stuck, failures, voice, tokens, connections, connectedUsers, expiredConnections,
    billing, billingRecent, organizations, apiTokens, appVersions,
  ] = await Promise.all([
    c("users").countDocuments(),
    compare("users"),
    compare("threads"),
    compare("posts"),
    compare("posts", "published_at"),
    compare("voicenotes"),
    activeUsers(since),
    activeUsers(previous, since),
    groupBy("users", "plan_tier"),
    c("users").countDocuments({ plan_tier: "pro", pro_expires_at: { $gt: now } }),
    c("users").countDocuments({ plan_tier: "free_trial", credit_balance: { $lte: 0 } }),
    agg("users", [{ $group: { _id: "$plan_tier", value: { $avg: "$credit_balance" } } }, { $sort: { _id: 1 } }]),
    c("trial_entitlements").countDocuments({ deleted_at: inRange }),
    series("users", "createdAt"),
    series("threads", "createdAt"),
    series("posts", "createdAt"),
    series("posts", "published_at"),
    funnel(),
    groupBy("threads", "input_type", { createdAt: inRange }),
    groupBy("posts", "status", { createdAt: inRange }),
    groupBy("posts", "platform", { createdAt: inRange }),
    groupBy("posts", "tone_applied", { createdAt: inRange, tone_applied: { $ne: null } }),
    c("posts").countDocuments({ status: "scheduled", scheduled_at: { $lt: new Date(now.getTime() - 5 * 60_000) } }),
    c("posts").countDocuments({ status: "publishing", publishing_started_at: { $lt: new Date(now.getTime() - 5 * 60_000) } }),
    agg("posts", [
      { $match: { status: "failed", updatedAt: inRange } },
      { $group: { _id: { platform: "$platform", error: { $substrCP: [{ $ifNull: ["$error_message", "Unknown"] }, 0, 160] } }, value: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: 10 },
    ]),
    agg("voicenotes", [
      { $match: { createdAt: inRange } },
      { $group: { _id: null, seconds: { $sum: "$duration_seconds" }, bytes: { $sum: "$file_size_bytes" }, failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } } } },
    ]),
    agg("threads", [
      { $match: { updatedAt: inRange } },
      { $project: { "messages.createdAt": 1, "messages.tokens_used": 1, "messages.message_type": 1 } },
      { $unwind: "$messages" },
      { $match: { "messages.createdAt": inRange } },
      { $group: { _id: "$messages.message_type", value: { $sum: "$messages.tokens_used" } } },
      { $match: { value: { $gt: 0 } } },
      { $sort: { value: -1 } },
    ]),
    groupBy("platformconnections", "platform", { connection_status: "active" }),
    agg("platformconnections", [{ $match: { connection_status: "active" } }, { $group: { _id: "$user_id" } }, { $count: "n" }]),
    c("platformconnections").countDocuments({ access_token_expires_at: { $lt: now } }),
    agg("billing_events", [
      { $match: { createdAt: inRange } },
      { $group: { _id: { type: "$event_type", outcome: "$outcome" }, value: { $sum: 1 } } },
      { $sort: { value: -1 } },
    ]),
    c("billing_events")
      .find({}, { projection: { _id: 0, createdAt: 1, event_type: 1, product_id: 1, outcome: 1 } })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray(),
    c("organizations").countDocuments({ is_active: true }),
    c("apitokens").countDocuments({ status: "active" }),
    c("app_configs")
      .find({}, { projection: { _id: 0, osType: 1, minSupportedVersion: 1, latestVersion: 1 } })
      .sort({ osType: 1 })
      .toArray(),
  ]);

  return {
    generatedAt: now.toISOString(),
    totalUsers, signups, threads, posts, published, voiceNotes,
    active: { current: active, before: activeBefore },
    plans, payingPro, outOfCredits, deletedAccounts,
    credits: credits.map((r) => ({ label: String(r._id ?? "none"), value: Math.round(r.value ?? 0) })),
    signupSeries, threadSeries, postSeries, publishedSeries,
    activation, threadTypes, postStatus, postPlatforms, tones, overdue, stuck,
    failures: failures.map((r) => [String(r._id.platform), String(r._id.error), r.value as number]),
    voice: {
      minutes: Math.round((voice[0]?.seconds ?? 0) / 60),
      megabytes: Math.round((voice[0]?.bytes ?? 0) / 1_048_576),
      failed: (voice[0]?.failed as number) ?? 0,
    },
    tokens: tokens.map((r) => ({ label: String(r._id), value: r.value as number })),
    connections,
    connectedUsers: (connectedUsers[0]?.n as number) ?? 0,
    expiredConnections,
    billing: billing.map((r) => [String(r._id.type), String(r._id.outcome), r.value as number]),
    billingRecent: billingRecent.map((r) => [
      r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 16).replace("T", " ") : "",
      String(r.event_type),
      String(r.product_id ?? ""),
      String(r.outcome),
    ]),
    organizations, apiTokens,
    appVersions: appVersions.map((r) => [String(r.osType), String(r.minSupportedVersion), String(r.latestVersion)]),
  };
}
