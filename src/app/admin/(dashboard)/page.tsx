import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { getStats } from "@/lib/admin/stats";
import { Bars, Card, Stat, Table } from "@/components/admin/ui";
import TrendChart from "@/components/admin/TrendChart";
import UsersTable from "@/components/admin/UsersTable";

const RANGES = [7, 30, 90, 365];

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin();
  const requested = Number((await searchParams).range);
  const days = RANGES.includes(requested) ? requested : 30;

  const stats = await getStats(days).catch((error: unknown) => {
    console.error("admin: could not load stats", error instanceof Error ? error.message : error);
    return null;
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Mondy admin</h1>
        <div className="flex items-center gap-2 text-sm font-bold">
          <nav aria-label="Date range" className="flex gap-1">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={`/admin?range=${r}`}
                aria-current={r === days ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 ${r === days ? "bg-mondy-ink text-white" : "bg-white"}`}
              >
                {r}d
              </Link>
            ))}
          </nav>
          <form action={logout}>
            <button className="rounded-lg border border-mondy-ink/20 px-3 py-1.5">Sign out</button>
          </form>
        </div>
      </header>

      {!stats ? (
        <p role="alert" className="rounded-2xl bg-white p-5">
          Could not read the database. Check <code>ADMIN_MONGODB_URI</code>, the database name and the Atlas network access list. Details are in the server log.
        </p>
      ) : (
        <>
          <p className="text-sm text-mondy-ink/60">
            Last {days} days, UTC. Updated {stats.generatedAt.slice(0, 16).replace("T", " ")}. Deleted accounts remove their content, so past figures can fall.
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
            <Card title="Signups per day"><TrendChart data={stats.signupSeries} /></Card>
            <Card title="Threads per day"><TrendChart data={stats.threadSeries} /></Card>
            <Card title="Posts generated per day"><TrendChart data={stats.postSeries} /></Card>
            <Card title="Posts published per day"><TrendChart data={stats.publishedSeries} /></Card>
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

      <Card title="Users"><UsersTable /></Card>
    </div>
  );
}
