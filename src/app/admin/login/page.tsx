import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdminPassword, isSignedIn, MIN_PASSWORD_LENGTH } from "@/lib/admin/auth";
import LoginForm from "@/components/admin/LoginForm";

export default async function LoginPage() {
  if (await isSignedIn()) redirect("/admin");

  return (
    <div className="admin-login mx-auto mt-24 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-8 shadow-mondy-form">
      <h1 className="mb-6 flex items-center gap-1 text-2xl font-bold">
        <Image src="/Mondyicon.png" alt="" width={48} height={48} className="-ml-2" priority />
        Mondy admin
      </h1>
      {getAdminPassword() ? (
        <LoginForm />
      ) : (
        <p>
          Set <code>ADMIN_DASHBOARD_PASSWORD</code> ({MIN_PASSWORD_LENGTH}+ characters) on the server to enable sign-in.
        </p>
      )}
    </div>
  );
}
