import Link from "next/link";
import { toStamp, type Range } from "@/lib/admin/range";
import { LinkSpinner } from "./RangeLoading";

/** Preset links plus a custom from/to form. Works without client JavaScript. */
export default function RangePicker({ path, presets, range }: { path: string; presets: number[]; range: Range }) {
  const input = "rounded-lg border border-mondy-ink/20 bg-white px-2 py-1";
  // Remount the inputs when the range changes, so they show the new values.
  const key = `${range.from.getTime()}-${range.days}`;

  return (
    <div className="space-y-2 text-sm font-bold">
      <nav aria-label="Date range" className="flex flex-wrap gap-1">
        {presets.map((r) => (
          <Link
            key={r}
            href={`${path}?range=${r}`}
            aria-current={r === range.days ? "page" : undefined}
            className={`flex items-center rounded-lg px-3 py-1.5 ${r === range.days ? "bg-mondy-ink text-white" : "bg-white"}`}
          >
            {r}d
            <LinkSpinner />
          </Link>
        ))}
      </nav>
      <form key={key} action={path} className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1">
          From
          <input type="datetime-local" name="from" required defaultValue={toStamp(range.from)} className={input} />
        </label>
        <label className="flex items-center gap-1">
          To
          <input type="datetime-local" name="to" required defaultValue={toStamp(new Date(range.to.getTime() - (range.days ? 0 : 60_000)))} className={input} />
        </label>
        <span className="text-mondy-ink/60">UTC</span>
        <button className={`rounded-lg px-3 py-1.5 ${range.days ? "border border-mondy-ink/20" : "bg-mondy-ink text-white"}`}>Apply</button>
      </form>
      {range.error && <p role="alert" className="text-red-700">{range.error}</p>}
    </div>
  );
}
