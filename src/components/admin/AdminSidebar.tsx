"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, ScrollText, Users } from "lucide-react";
import SignOut from "./SignOut";

const LINKS = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/users", label: "User list", Icon: Users },
  { href: "/admin/access", label: "Access log", Icon: ScrollText },
];

/**
 * With a mouse on wider screens, a narrow strip of icons that widens on hover or
 * keyboard focus (styles in admin.css). Touch devices cannot hover, so they keep
 * it open: a column on tablets, a bar across the top on phones.
 */
export default function AdminSidebar() {
  const path = usePathname();

  return (
    <div className="admin-side md:self-stretch">
      <aside className="flex shrink-0 flex-wrap items-center gap-2 border-b border-mondy-ink/10 bg-white p-4 md:sticky md:top-0 md:h-dvh md:w-56 md:flex-col md:flex-nowrap md:items-stretch md:border-b-0 md:border-r">
        <p className="mr-2 flex items-center gap-1 text-lg font-bold md:mb-4 md:px-1">
          <Image src="/Mondyicon.png" alt="" width={40} height={40} className="-m-1 max-w-none shrink-0" />
          <span className="admin-label">Mondy admin</span>
        </p>
        <nav aria-label="Admin" className="flex gap-1 md:flex-col">
          {LINKS.map(({ href, label, Icon }) => {
            const current = href === "/admin" ? path === href : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold ${current ? "bg-mondy-ink text-white" : "hover:bg-mondy-surface"}`}
              >
                <Icon size={18} aria-hidden className="shrink-0" /> <span className="admin-label">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto md:ml-0 md:mt-auto">
          <SignOut className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold hover:bg-mondy-surface">
            <LogOut size={18} aria-hidden className="shrink-0" /> <span className="admin-label">Sign out</span>
          </SignOut>
        </div>
      </aside>
    </div>
  );
}
