import { SignIn } from "@clerk/nextjs";
import Image from "next/image";
import { redirect } from "next/navigation";
import SignOut from "@/components/admin/SignOut";
import { currentVisitor, logAccess } from "@/lib/admin/auth";
import { adminUserIds, clerkConfigured } from "@/lib/admin/config";

export default async function LoginPage() {
  const visitor = await currentVisitor();
  if (visitor?.isAdmin) redirect("/admin");
  if (visitor) await logAccess(visitor, "refused", { once: true });

  return (
    <div className="admin-login mx-auto mt-16 flex w-[calc(100%-2rem)] max-w-md flex-col items-center gap-6 pb-8">
      <h1 className="flex items-center gap-1 text-2xl font-bold">
        <Image src="/Mondyicon.png" alt="" width={48} height={48} priority />
        Mondy admin
      </h1>
      {!clerkConfigured() ? (
        <p className="text-center">
          Set <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> on the server to enable sign-in.
        </p>
      ) : visitor ? (
        <div className="w-full rounded-2xl bg-white p-8 text-sm shadow-mondy-form">
          <p className="font-bold">This account does not have admin access.</p>
          <p className="mt-2 text-mondy-ink/60">
            To be added, send this user ID to whoever manages the dashboard:
          </p>
          <p className="mt-2 break-all"><code>{visitor.userId}</code></p>
          <SignOut className="mt-4 w-full cursor-pointer rounded-lg bg-mondy-ink py-2 font-bold text-white">Sign out</SignOut>
          {adminUserIds().length === 0 && <p className="mt-3 text-red-700">No admins are listed in ADMIN_CLERK_USER_IDS yet.</p>}
        </div>
      ) : (
        <SignIn routing="hash" withSignUp={false} forceRedirectUrl="/admin" appearance={{ elements: { footerAction: "hidden" } }} />
      )}
    </div>
  );
}
