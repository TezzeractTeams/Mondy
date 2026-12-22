"use client";

import { useActionState } from "react";
import { login } from "@/app/admin/actions";

export default function LoginForm() {
  const [error, action, pending] = useActionState(login, "");

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="password" className="text-sm font-bold">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="rounded-lg border border-mondy-ink/20 px-3 py-2"
      />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={pending} className="rounded-lg bg-mondy-ink px-3 py-2 font-bold text-white disabled:opacity-50">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
