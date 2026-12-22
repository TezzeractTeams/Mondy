"use client";

import { useEffect, useState, useTransition } from "react";
import { searchUsers } from "@/app/admin/actions";
import type { UserPage } from "@/lib/admin/users";

const HEAD = ["Email", "Name", "Plan", "Credits", "Joined", "Last activity", "Threads", "Posts", "Published", "Voice notes", "Platforms"];
const PAGE_SIZE = 25;

export default function UsersTable() {
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState("");
  const [result, setResult] = useState<UserPage | null>(null);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function load(page: number) {
    startTransition(async () => {
      try {
        setResult(await searchUsers(search, plan, page));
        setError(false);
      } catch {
        setError(true);
      }
    });
  }

  // Initial load, and reload when the plan filter changes. Search runs on submit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => load(1), [plan]);

  const pages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;
  const button = "rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm font-bold disabled:opacity-40";

  return (
    <div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(1);
        }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search users"
          placeholder="Email, name or username"
          className="min-w-64 rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm"
        />
        <select value={plan} onChange={(e) => setPlan(e.target.value)} aria-label="Plan" className="rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm">
          <option value="">All plans</option>
          <option value="free_trial">Free trial</option>
          <option value="pro">Pro</option>
          <option value="enterprise">Enterprise</option>
        </select>
        <button className={button}>Search</button>
      </form>

      {error && <p role="alert" className="mt-3 text-sm text-red-700">Could not load users. Reload the page and try again.</p>}

      <div className={`mt-4 overflow-x-auto ${pending ? "opacity-50" : ""}`}>
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b border-mondy-ink/10">
              {HEAD.map((h) => (
                <th key={h} className="py-2 pr-4 font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {result?.rows.map((u) => (
              <tr key={u.id} className="border-b border-mondy-ink/5">
                {[u.email, u.name, u.plan.replaceAll("_", " "), u.credits, u.joined, u.lastActivity || "never", u.threads, u.posts, u.published, u.voiceNotes, u.platforms || "none"].map((cell, i) => (
                  <td key={i} className="py-2 pr-4">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {result && (
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <span>{result.total.toLocaleString("en-US")} users · page {result.page} of {pages}</span>
          <span className="flex gap-2">
            <button type="button" className={button} disabled={pending || result.page <= 1} onClick={() => load(result.page - 1)}>Previous</button>
            <button type="button" className={button} disabled={pending || result.page >= pages} onClick={() => load(result.page + 1)}>Next</button>
          </span>
        </div>
      )}
    </div>
  );
}
