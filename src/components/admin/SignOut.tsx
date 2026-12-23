"use client";

import { useClerk } from "@clerk/nextjs";
import { recordSignOut } from "@/app/admin/actions";

/** Signs out of Clerk; the log entry is written first, while still signed in. */
export default function SignOut({ className, children }: { className?: string; children: React.ReactNode }) {
  const { signOut } = useClerk();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await recordSignOut().catch(() => {});
        await signOut({ redirectUrl: "/admin/login" });
      }}
    >
      {children}
    </button>
  );
}
