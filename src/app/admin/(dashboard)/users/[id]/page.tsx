import Link from "next/link";
import { User } from "lucide-react";
import { notFound } from "next/navigation";
import { logAccess, requireAdmin } from "@/lib/admin/auth";
import { getUserProfile } from "@/lib/admin/user-profile";
import { isHourly, parseRange, rangeLabel } from "@/lib/admin/range";
import RangePicker from "@/components/admin/RangePicker";
import { Bars, Card, PageTitle, Stat, Table } from "@/components/admin/ui";
import TrendChart from "@/components/admin/TrendChart";

const RANGES = [30, 90, 365];

export default async function UserProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const admin = await requireAdmin();
  const { id } = await params;
  const range = parseRange(await searchParams, RANGES, 90);

  const user = await getUserProfile(id, range);
  if (!user) notFound();
  await logAccess(admin, "user_profile", { detail: id });

  return (
    <div className="space-y-8">
      <header>
        <Link href="/admin/users" className="text-sm font-bold text-mondy-accent-deep">← User list</Link>
        <div className="mt-2"><PageTitle Icon={User}>{user.name || user.email}</PageTitle></div>
        <p className="break-words text-mondy-ink/60">{user.email}</p>
      </header>

      <Card title="Profile">
        <dl className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
          {user.details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-mondy-ink/60">{label}</dt>
              <dd className="break-words font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Threads" value={user.threads} note="all time" />
        <Stat label="Posts generated" value={user.posts} note="all time" />
        <Stat label="Posts published" value={user.published} note="all time" />
        <Stat label="Voice notes" value={user.voiceNotes} note={`${user.voiceMinutes} minutes, all time`} />
      </div>

      <div className="space-y-2">
        <h2 className="font-bold">
          Activity {isHourly(range) ? "by hour" : "by day"}: {rangeLabel(range)} (UTC)
        </h2>
        <RangePicker path={`/admin/users/${id}`} presets={RANGES} range={range} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Threads"><TrendChart data={user.threadSeries} /></Card>
        <Card title="Posts generated"><TrendChart data={user.postSeries} /></Card>
        <Card title="Posts published"><TrendChart data={user.publishedSeries} /></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card title="Posts by platform" note="All time"><Bars data={user.postPlatforms} /></Card>
        <Card title="Posts by status" note="All time"><Bars data={user.postStatus} /></Card>
        <Card title="Tones" note="All time"><Bars data={user.tones.slice(0, 8)} /></Card>
        <Card title="Thread input" note="All time"><Bars data={user.threadTypes} /></Card>
        <Card title="AI tokens" note="All time, by message type"><Bars data={user.tokens} /></Card>
      </div>

      <Card title="Connected platforms">
        <Table head={["Platform", "Handle", "State", "Connected (UTC)"]} rows={user.connections} />
      </Card>
      <Card title="Recent posts" note="Latest 20, details only">
        <Table head={["Created (UTC)", "Platform", "Status", "Tone", "Scheduled", "Published", "Error"]} rows={user.recentPosts} />
      </Card>
      <Card title="Billing events" note="Latest 20">
        <Table head={["Time (UTC)", "Event", "Product", "Outcome"]} rows={user.billing} />
      </Card>
    </div>
  );
}
