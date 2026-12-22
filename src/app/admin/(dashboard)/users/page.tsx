import { Users } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import UsersTable from "@/components/admin/UsersTable";
import { Card, PageTitle } from "@/components/admin/ui";

export default async function UserListPage() {
  await requireAdmin();

  return (
    <div className="space-y-8">
      <PageTitle Icon={Users}>User list</PageTitle>
      <Card title="Users" note="Click an email to open the profile">
        <UsersTable />
      </Card>
    </div>
  );
}
