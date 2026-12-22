"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { searchUsers } from "@/app/admin/actions";
import type { UserFilters, UserPage } from "@/lib/admin/users";
import Spinner from "./Spinner";

/** Label, sort key, and the direction of the first click: A to Z for text, largest or newest first otherwise. */
const COLUMNS: [string, string, "asc" | "desc"][] = [
  ["Email", "email", "asc"],
  ["Name", "name", "asc"],
  ["Plan", "plan", "asc"],
  ["Credits", "credits", "desc"],
  ["Joined", "joined", "desc"],
  ["Last activity", "lastActivity", "desc"],
  ["Threads", "threads", "desc"],
  ["Posts", "posts", "desc"],
  ["Published", "published", "desc"],
  ["Voice notes", "voiceNotes", "desc"],
  ["Platforms", "platforms", "desc"],
];
const PAGE_SIZE = 25;
const NO_FILTERS: UserFilters = { search: "", plan: "", platform: "", joined: "", joinedFrom: "", joinedTo: "", activity: "", sort: "joined:desc" };
const SELECTS: { key: Exclude<keyof UserFilters, "search" | "joinedFrom" | "joinedTo" | "sort">; label: string; options: [string, string][] }[] = [
  { key: "plan", label: "Plan", options: [["", "All plans"], ["free_trial", "Free trial"], ["pro", "Pro"], ["enterprise", "Enterprise"]] },
  {
    key: "activity",
    label: "Activity",
    options: [["", "Any activity"], ["active", "Active in last 30 days"], ["inactive", "Inactive 30+ days"], ["never", "Never created anything"], ["published", "Has published"], ["no_credits", "Out of credits"]],
  },
  { key: "platform", label: "Connected platform", options: [["", "Any platform"], ["linkedin", "LinkedIn"], ["twitter", "Twitter"], ["threads", "Threads"], ["facebook", "Facebook"]] },
  { key: "joined", label: "Joined", options: [["", "Joined any time"], ["7", "Joined last 7 days"], ["30", "Joined last 30 days"], ["90", "Joined last 90 days"], ["365", "Joined last 365 days"], ["custom", "Custom join period…"]] },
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

  const [sortColumn, sortDirection] = filters.sort.split(":");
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
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          aria-label="Search users"
          placeholder="Email, name or username"
          className="min-w-64 rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm"
        />
        {SELECTS.map(({ key, label, options }) => (
          <select
            key={key}
            value={filters[key]}
            onChange={(e) => apply({ ...filters, [key]: e.target.value })}
            aria-label={label}
            className="rounded-lg border border-mondy-ink/20 px-3 py-1.5 text-sm"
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

      <div className={`mt-4 overflow-x-auto ${pending ? "opacity-50" : ""}`}>
        <table className="w-full whitespace-nowrap text-left text-sm">
          <thead>
            <tr className="border-b border-mondy-ink/10">
              {COLUMNS.map(([label, column, first]) => {
                const sorted = column === sortColumn;
                const next = sorted ? (sortDirection === "asc" ? "desc" : "asc") : first;
                const Arrow = !sorted ? ArrowUpDown : sortDirection === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={column} aria-sort={sorted ? (sortDirection === "asc" ? "ascending" : "descending") : undefined} className="py-2 pr-4 font-bold">
                    <button type="button" onClick={() => apply({ ...filters, sort: `${column}:${next}` })} className="flex cursor-pointer items-center gap-1">
                      {label}
                      <Arrow size={14} aria-hidden className={sorted ? "" : "opacity-30"} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {result?.rows.map((u) => (
              <tr key={u.id} className="border-b border-mondy-ink/5">
                <td className="py-2 pr-4">
                  <Link href={`/admin/users/${u.id}`} prefetch={false} className="font-bold text-mondy-accent-deep underline">
                    {u.email}
                  </Link>
                </td>
                {[u.name, u.plan.replaceAll("_", " "), u.credits, u.joined, u.lastActivity || "never", u.threads, u.posts, u.published, u.voiceNotes, u.platforms || "none"].map((cell, i) => (
                  <td key={i} className="py-2 pr-4">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!result && !error && (
        <div className="flex justify-center py-12 text-sm font-bold text-mondy-ink/60">
          <Spinner size={24} label="Loading users…" />
        </div>
      )}

      {result && (
        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <span>{result.total.toLocaleString("en-US")} users · page {result.page} of {pages}{pending && <Spinner className="ml-2 align-middle" />}</span>
          <span className="flex gap-2">
            <button type="button" className={button} disabled={pending || result.page <= 1} onClick={() => load(result.page - 1)}>Previous</button>
            <button type="button" className={button} disabled={pending || result.page >= pages} onClick={() => load(result.page + 1)}>Next</button>
          </span>
        </div>
      )}
    </div>
  );
}
