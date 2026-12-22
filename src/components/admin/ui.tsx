import type { LucideIcon } from "lucide-react";
import type { Count } from "@/lib/admin/stats";

export const format = (n: number) => n.toLocaleString("en-US");

/** Page heading with the same icon the sidebar uses for that section. */
export function PageTitle({ Icon, children }: { Icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h1 className="flex min-w-0 items-center gap-3 text-3xl font-bold">
      <Icon size={28} aria-hidden className="shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </h1>
  );
}

export function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl bg-white p-5">
      <h2 className="font-bold">{title}</h2>
      {note && <p className="text-sm text-mondy-ink/60">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Stat({ label, value, before, note }: { label: string; value: number; before?: number; note?: string }) {
  const change = before ? Math.round(((value - before) / before) * 100) : null;
  return (
    <div className="rounded-2xl bg-white p-5">
      <p className="text-sm text-mondy-ink/60">{label}</p>
      <p className="mt-1 text-3xl font-bold">{format(value)}</p>
      <p className="mt-1 text-sm text-mondy-ink/60">
        {before === undefined
          ? note
          : change === null
            ? "none in previous period"
            : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs previous period`}
      </p>
    </div>
  );
}

/** Horizontal bars with every value printed, so it doubles as its own table. */
export function Bars({ data }: { data: Count[] }) {
  if (!data.length) return <Empty />;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">{d.label.replaceAll("_", " ")}</span>
            <span className="font-bold tabular-nums">{format(d.value)}</span>
          </div>
          <div className="mt-1 h-2">
            <div className="admin-bar-x h-2 rounded-r bg-mondy-accent-deep" style={{ width: `${(Math.max(d.value, 0) / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  if (!rows.length) return <Empty />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-mondy-ink/10">
            {head.map((h) => (
              <th key={h} className="py-2 pr-4 font-bold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-mondy-ink/5">
              {row.map((cell, j) => (
                <td key={j} className="py-2 pr-4 align-top tabular-nums">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-mondy-ink/60">Nothing to show.</p>;
}
