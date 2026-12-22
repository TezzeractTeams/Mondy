/** Date ranges for the admin area. Everything is UTC. */
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const MAX_RANGE_DAYS = 1100;
/** Ranges up to this long are charted by hour instead of by day. */
const HOURLY_UP_TO = 3 * DAY;

export type Range = {
  from: Date;
  /** Exclusive. */
  to: Date;
  /** Start of the comparison period, which ends at `from`. */
  previous: Date;
  /** Set when a preset is selected. */
  days: number | null;
  error: string | null;
};

/** Parses a `datetime-local` value as UTC. */
export function parseStamp(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
}

export const toStamp = (date: Date) => date.toISOString().slice(0, 16);

function preset(days: number, error: string | null = null): Range {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const from = new Date(today - (days - 1) * DAY);
  return { from, to: now, previous: new Date(from.getTime() - days * DAY), days, error };
}

export function parseRange(
  params: { range?: string; from?: string; to?: string },
  presets: number[],
  fallback: number,
): Range {
  if (params.from || params.to) {
    const from = parseStamp(params.from);
    const end = parseStamp(params.to);
    if (!from || !end) return preset(fallback, "Enter both a start and an end date and time.");
    // The end minute is included.
    const to = new Date(end.getTime() + 60_000);
    const length = to.getTime() - from.getTime();
    if (length <= 60_000) return preset(fallback, "The end must be after the start.");
    if (length > MAX_RANGE_DAYS * DAY) return preset(fallback, `Choose a range of ${MAX_RANGE_DAYS} days or less.`);
    return { from, to, previous: new Date(from.getTime() - length), days: null, error: null };
  }
  const requested = Number(params.range);
  return preset(presets.includes(requested) ? requested : fallback);
}

export function rangeLabel({ from, to, days }: Range): string {
  if (days) return `Last ${days} days`;
  const text = (date: Date) => toStamp(date).replace("T", " ");
  return `${text(from)} to ${text(new Date(to.getTime() - 60_000))}`;
}

export const isHourly = ({ from, to }: Range) => to.getTime() - from.getTime() <= HOURLY_UP_TO;

/** Mongo `$dateToString` format matching the keys from `bucketKeys`. */
export const bucketFormat = (range: Range) => (isHourly(range) ? "%Y-%m-%d %H:00" : "%Y-%m-%d");

/** Every hour or day in the range, so that empty ones chart as zero. */
export function bucketKeys(range: Range): string[] {
  const hourly = isHourly(range);
  const step = hourly ? HOUR : DAY;
  const keys: string[] = [];
  for (let t = Math.floor(range.from.getTime() / step) * step; t < range.to.getTime(); t += step) {
    const iso = new Date(t).toISOString();
    keys.push(hourly ? `${iso.slice(0, 10)} ${iso.slice(11, 13)}:00` : iso.slice(0, 10));
  }
  return keys;
}
