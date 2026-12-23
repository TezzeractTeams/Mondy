import { ScrollText } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { recentAccess, storeConfigured, type AccessEntry, type AccessEvent } from "@/lib/admin/store";
import { Card, PageTitle, Table } from "@/components/admin/ui";

const LABELS: Record<AccessEvent, string> = {
  sign_in: "Signed in",
  refused: "Refused: not an admin",
  sign_out: "Signed out",
  user_list: "Viewed user list",
  user_profile: "Viewed user profile",
};

export default async function AccessLogPage() {
  await requireAdmin();
  const configured = storeConfigured();
  let entries: AccessEntry[] = [];
  let failed = false;
  try {
    entries = await recentAccess();
  } catch {
    failed = true;
  }

  return (
    <div className="space-y-8">
      <PageTitle Icon={ScrollText}>Access log</PageTitle>

      {!configured ? (
        <Card title="Not set up">
          <p className="text-sm">
            Set <code>ADMIN_AUDIT_MONGODB_URI</code> on the server to keep this log. See
            <code> docs/admin-dashboard.md</code>.
          </p>
        </Card>
      ) : (
        <Card title="Latest activity" note="Newest 200 entries, UTC">
          {failed ? (
            <p role="alert" className="text-sm text-red-700">Could not load the log.</p>
          ) : (
            <Table
              head={["When", "Who", "What", "Detail", "Address", "Browser"]}
              rows={entries.map((e) => [
                  e.at.toISOString().slice(0, 19).replace("T", " "),
                  e.who,
                  LABELS[e.event] ?? e.event,
                  e.detail ?? "",
                  e.ip,
                  e.browser,
                ])}
            />
          )}
        </Card>
      )}
    </div>
  );
}
