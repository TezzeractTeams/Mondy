import AdminSidebar from "@/components/admin/AdminSidebar";
import { logAccess, requireAdmin } from "@/lib/admin/auth";

/**
 * Signed-in pages. Checked here too because this runs before `loading.tsx` starts
 * streaming, so signed-out visitors are redirected without seeing the panel.
 * Each page still calls `requireAdmin` itself: layouts are not re-run on navigation.
 */
export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await logAccess(await requireAdmin(), "sign_in", { once: true });

  return (
    <div className="flex min-h-dvh flex-col md:flex-row md:items-start">
      <AdminSidebar />
      <div className="w-full min-w-0 flex-1 px-4 py-8 md:px-8">
        <div className="admin-page mx-auto max-w-7xl">{children}</div>
      </div>
    </div>
  );
}
