import { redirect } from "next/navigation";
import { getAdminPassword, isSignedIn, MIN_PASSWORD_LENGTH } from "@/lib/admin/auth";
import LoginForm from "@/components/admin/LoginForm";

export default async function LoginPage() {
  if (await isSignedIn()) redirect("/admin");

  return (
    <div className="mx-auto mt-24 max-w-sm rounded-2xl bg-white p-8 shadow-mondy-form">
      <h1 className="mb-6 text-2xl font-bold">Mondy admin</h1>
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
