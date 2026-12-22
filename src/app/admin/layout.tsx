import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="mx-auto w-full max-w-[112rem] px-4 py-8 tracking-normal text-mondy-ink">{children}</main>;
}
