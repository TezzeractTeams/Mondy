import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { clerkConfigured } from "@/lib/admin/config";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const page = <main className="admin-root w-full tracking-normal text-mondy-ink">{children}</main>;

  // Clerk is loaded for the admin area only, never for the public site.
  return clerkConfigured() ? (
    <ClerkProvider signInUrl="/admin/login" afterSignOutUrl="/admin/login" telemetry={false}>
      {page}
    </ClerkProvider>
  ) : (
    page
  );
}
