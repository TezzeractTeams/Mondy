"use client";

import { useState } from "react";
import type { Point } from "@/lib/admin/stats";

/** Single-series daily bars with a hover/focus readout and a table view. */
export default function TrendChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const point = active === null ? null : data[active];

  return (
    <div>
      <p className="h-5 text-sm tabular-nums" aria-live="polite">
        {point ? `${point.date}: ${point.value.toLocaleString("en-US")}` : `${total.toLocaleString("en-US")} total`}
      </p>
      <div className="mt-2 flex gap-2">
        <div className="flex h-32 flex-col justify-between text-right text-xs text-mondy-ink/60">
          <span>{max.toLocaleString("en-US")}</span>
          <span>0</span>
        </div>
        <div
          className={`flex h-32 min-w-0 flex-1 items-end border-b border-mondy-ink/20 ${data.length > 120 ? "" : "gap-0.5"}`}
          onMouseLeave={() => setActive(null)}
        >
          {data.map((d, i) => (
            <div key={d.date} className="flex h-full min-w-0 flex-1 items-end" onMouseEnter={() => setActive(i)}>
              <div
                className={`admin-bar-y w-full rounded-t ${active === i ? "bg-mondy-ink" : "bg-mondy-accent-deep"}`}
                style={{ height: `${(d.value / max) * 100}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between text-xs text-mondy-ink/60">
        <span>{data[0]?.date}</span>
        <span>{data.at(-1)?.date}</span>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-mondy-ink/60">Show as table</summary>
        <div className="max-h-48 overflow-y-auto">
          <table className="w-full tabular-nums">
            <tbody>
              {data.map((d) => (
                <tr key={d.date}>
                  <td>{d.date}</td>
                  <td className="text-right">{d.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
