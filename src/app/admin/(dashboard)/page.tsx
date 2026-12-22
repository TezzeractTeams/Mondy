import { logout } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { getStats } from "@/lib/admin/stats";
import { isHourly, parseRange, rangeLabel } from "@/lib/admin/range";
import RangePicker from "@/components/admin/RangePicker";
import { Bars, Card, Stat, Table } from "@/components/admin/ui";
import TrendChart from "@/components/admin/TrendChart";
import UsersTable from "@/components/admin/UsersTable";

const RANGES = [7, 30, 90, 365];

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  await requireAdmin();
  const range = parseRange(await searchParams, RANGES, 30);
  const unit = isHourly(range) ? "per hour" : "per day";

  const stats = await getStats(range).catch((error: unknown) => {
    console.error("admin: could not load stats", error instanceof Error ? error.message : error);
    return null;
  });

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_27rem]">
      <div className="min-w-0 space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold">Mondy admin</h1>
          <div className="text-sm font-bold">
            <form action={logout}>
              <button className="rounded-lg border border-mondy-ink/20 px-3 py-1.5">Sign out</button>
            </form>
          </div>
        </header>

        <RangePicker path="/admin" presets={RANGES} range={range} />

        {!stats ? (
          <p role="alert" className="rounded-2xl bg-white p-5">
            Could not read the database. Check <code>ADMIN_MONGODB_URI</code>, the database name and the Atlas network access list. Details are in the server log.
          </p>
        ) : (
          <>
            <p className="text-sm text-mondy-ink/60">
              {rangeLabel(range)}, UTC. Updated {stats.generatedAt.slice(0, 16).replace("T", " ")}. Deleted accounts remove their content, so past figures can fall.
            </p>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Stat label="Total users" value={stats.totalUsers} note="all time" />
              <Stat label="New signups" value={stats.signups.current} before={stats.signups.before} />
              <Stat label="Active users" value={stats.active.current} before={stats.active.before} />
              <Stat label="Paying Pro" value={stats.payingPro} note="unexpired now" />
              <Stat label="Threads" value={stats.threads.current} before={stats.threads.before} />
              <Stat label="Posts generated" value={stats.posts.current} before={stats.posts.before} />
              <Stat label="Posts published" value={stats.published.current} before={stats.published.before} />
              <Stat label="Voice notes" value={stats.voiceNotes.current} before={stats.voiceNotes.before} />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card title={`Signups ${unit}`}><TrendChart data={stats.signupSeries} /></Card>
              <Card title={`Threads ${unit}`}><TrendChart data={stats.threadSeries} /></Card>
              <Card title={`Posts generated ${unit}`}><TrendChart data={stats.postSeries} /></Card>
              <Card title={`Posts published ${unit}`}><TrendChart data={stats.publishedSeries} /></Card>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <Card title="Activation" note="Users who signed up in this period"><Bars data={stats.activation} /></Card>
              <Card title="Users by plan" note="All users"><Bars data={stats.plans} /></Card>
              <Card title="Average credit balance" note="By plan, now"><Bars data={stats.credits} /></Card>
              <Card title="Posts by platform"><Bars data={stats.postPlatforms} /></Card>
              <Card title="Posts by status"><Bars data={stats.postStatus} /></Card>
              <Card title="Top tones"><Bars data={stats.tones.slice(0, 8)} /></Card>
              <Card title="Thread input"><Bars data={stats.threadTypes} /></Card>
              <Card title="AI tokens" note="By message type"><Bars data={stats.tokens} /></Card>
              <Card title="Connected platforms" note="Active connections, now"><Bars data={stats.connections} /></Card>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <Stat label="Users with a platform" value={stats.connectedUsers} note="now" />
              <Stat label="Expired connections" value={stats.expiredConnections} note="access token past expiry" />
              <Stat label="Trials out of credits" value={stats.outOfCredits} note="now" />
              <Stat label="Accounts deleted" value={stats.deletedAccounts} note="this period" />
              <Stat label="Organizations" value={stats.organizations} note="active" />
              <Stat label="API tokens" value={stats.apiTokens} note="active" />
              <Stat label="Voice minutes" value={stats.voice.minutes} note={`${stats.voice.megabytes} MB, ${stats.voice.failed} failed`} />
              <Stat label="Overdue posts" value={stats.overdue} note="scheduled 5+ min ago" />
              <Stat label="Stuck publishing" value={stats.stuck} note="5+ min" />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card title="Publishing errors" note="Ten most common"><Table head={["Platform", "Error", "Posts"]} rows={stats.failures} /></Card>
              <Card title="Billing events" note="Counts only; the database holds no revenue amounts"><Table head={["Event", "Outcome", "Count"]} rows={stats.billing} /></Card>
              <Card title="Latest billing events"><Table head={["Time (UTC)", "Event", "Product", "Outcome"]} rows={stats.billingRecent} /></Card>
              <Card title="App versions"><Table head={["Platform", "Minimum", "Latest"]} rows={stats.appVersions} /></Card>
            </div>
          </>
        )}

      </div>

      {/* On wide screens the list stays in view and scrolls on its own. */}
      <aside aria-label="Users" className="flex min-w-0 flex-col rounded-2xl bg-white p-5 xl:sticky xl:top-4 xl:h-[calc(100vh-2rem)]">
        <h2 className="mb-3 font-bold">Users</h2>
        <UsersTable />
      </aside>
    </div>
  );
}
