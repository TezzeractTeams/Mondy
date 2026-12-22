import AdminSidebar from "@/components/admin/AdminSidebar";

/** Signed-in pages. Each page still calls `requireAdmin` itself. */
export default function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row md:items-start">
      <AdminSidebar />
      <div className="w-full min-w-0 flex-1 px-4 py-8 md:px-8">
        <div className="admin-page mx-auto max-w-7xl">{children}</div>
      </div>
    </div>
  );
}
