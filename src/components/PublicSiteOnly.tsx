"use client";

import { usePathname } from "next/navigation";

/** Keeps analytics tags and the consent banner off the admin area, which shows user data. */
export default function PublicSiteOnly({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/admin") ? null : children;
}
