"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { searchUsers } from "@/app/admin/actions";
import type { UserFilters, UserPage } from "@/lib/admin/users";

const PAGE_SIZE = 25;
const NO_FILTERS: UserFilters = { search: "", plan: "", platform: "", joined: "", joinedFrom: "", joinedTo: "", activity: "", sort: "newest" };
const SELECTS: { key: Exclude<keyof UserFilters, "search" | "joinedFrom" | "joinedTo">; label: string; options: [string, string][] }[] = [
  { key: "plan", label: "Plan", options: [["", "All plans"], ["free_trial", "Free trial"], ["pro", "Pro"], ["enterprise", "Enterprise"]] },
  {
    key: "activity",
    label: "Activity",
    options: [["", "Any activity"], ["active", "Active in last 30 days"], ["inactive", "Inactive 30+ days"], ["never", "Never created anything"], ["published", "Has published"], ["no_credits", "Out of credits"]],
  },
  { key: "platform", label: "Connected platform", options: [["", "Any platform"], ["linkedin", "LinkedIn"], ["twitter", "Twitter"], ["threads", "Threads"], ["facebook", "Facebook"]] },
  { key: "joined", label: "Joined", options: [["", "Joined any time"], ["7", "Joined last 7 days"], ["30", "Joined last 30 days"], ["90", "Joined last 90 days"], ["365", "Joined last 365 days"], ["custom", "Custom join period…"]] },
  { key: "sort", label: "Sort", options: [["newest", "Newest first"], ["oldest", "Oldest first"], ["most_credits", "Most credits"], ["fewest_credits", "Fewest credits"]] },
];

export default function UsersTable() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [result, setResult] = useState<UserPage | null>(null);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function load(page: number, next: UserFilters = filters) {
    startTransition(async () => {
      try {
        setResult(await searchUsers(next, page));
        setError(false);
      } catch {
        setError(true);
      }
    });
  }

  // Initial load. Dropdowns reload on change; typed search runs on submit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => load(1), []);

  function apply(next: UserFilters) {
    setFilters(next);
    load(1, next);
  }

  const pages = result ? Math.max(1, Math.ceil(result.total / PAGE_SIZE)) : 1;
  const button = "rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm font-bold disabled:opacity-40";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(1);
        }}
      >
        <input
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label="Search users"
          placeholder="Email, name or username"
          className="w-full rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm"
        />
        {SELECTS.map(({ key, label, options }) => (
          <select
            key={key}
            value={filters[key]}
            onChange={(e) => apply({ ...filters, [key]: e.target.value })}
            aria-label={label}
            className="min-w-0 flex-1 basis-40 rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm"
          >
            {options.map(([value, text]) => (
              <option key={value} value={value}>{text}</option>
            ))}
          </select>
        ))}
        {filters.joined === "custom" &&
          ([["joinedFrom", "Joined from"], ["joinedTo", "to"]] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-1 text-sm font-bold">
              {label}
              <input
                type="datetime-local"
                value={filters[key]}
                onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
                className="rounded-lg border border-mondy-ink/20 px-2 py-1"
              />
            </label>
          ))}
        {filters.joined === "custom" && <span className="self-center text-sm text-mondy-ink/60">UTC, then press Search</span>}
        <button className={button}>Search</button>
        <button type="button" className={button} onClick={() => apply(NO_FILTERS)}>Clear</button>
      </form>

      {error && <p role="alert" className="mt-3 text-sm text-red-700">Could not load users. Reload the page and try again.</p>}

      <ul className={`mt-4 min-h-0 flex-1 divide-y divide-mondy-ink/10 overflow-y-auto pr-3 border-t border-mondy-ink/10 ${pending ? "opacity-50" : ""}`}>
        {result?.rows.map((u) => (
          <li key={u.id}>
            <Link href={`/admin/users/${u.id}`} prefetch={false} className="block py-3 text-sm hover:bg-mondy-surface">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate font-bold text-mondy-accent-deep">{u.email}</span>
                <span className="shrink-0 text-xs">{u.plan.replaceAll("_", " ")}</span>
              </span>
              <span className="mt-1 block truncate">{u.name} · {u.credits} credits</span>
              <span className="block tabular-nums text-mondy-ink/60">
                {u.threads} threads · {u.posts} posts · {u.published} published · {u.voiceNotes} voice notes
              </span>
              <span className="block truncate text-mondy-ink/60">
                Joined {u.joined} · active {u.lastActivity || "never"} · {u.platforms || "no platforms"}
              </span>
            </Link>
          </li>
        ))}
        {result?.rows.length === 0 && <li className="py-3 text-sm text-mondy-ink/60">No users match.</li>}
      </ul>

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
