import type { Session } from "./store";

export const HOUR = 3_600_000;
/** yyyy-mm-dd in local time */
export const isoDay = (t: number) => new Date(t).toLocaleDateString("en-CA");
export const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);
export const addDays = (t: number, n: number) => {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
};
export const addMonths = (t: number, n: number) => {
  const d = new Date(t);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return d.getTime();
};
export const startOfWeek = (t: number, first: number) =>
  addDays(startOfDay(t), -((new Date(t).getDay() - first + 7) % 7));

export type Period = "day" | "week" | "month" | "year";
export function range(
  period: Period,
  t: number,
  first: number,
): [number, number] {
  if (period === "day") return [startOfDay(t), addDays(startOfDay(t), 1)];
  if (period === "week") {
    const s = startOfWeek(t, first);
    return [s, addDays(s, 7)];
  }
  if (period === "year") {
    const s = new Date(startOfDay(t)).setMonth(0, 1);
    return [s, addMonths(s, 12)];
  }
  const s = addMonths(startOfDay(t), 0);
  return [s, addMonths(s, 1)];
}
export const shift = (period: Period, t: number, n: number) =>
  period === "year"
    ? addMonths(t, n * 12)
    : period === "month"
      ? addMonths(t, n)
      : addDays(t, period === "week" ? n * 7 : n);

/** Milliseconds per area inside [from, to). Sessions crossing a boundary are split. */
export function totals(
  sessions: Session[],
  from: number,
  to: number,
  now: number,
) {
  const out: Record<string, number> = {};
  for (const s of sessions) {
    const ms = Math.min(s.end ?? now, to) - Math.max(s.start, from);
    if (ms > 0) out[s.areaId] = (out[s.areaId] ?? 0) + ms;
  }
  return out;
}
export const sum = (r: Record<string, number>) =>
  Object.values(r).reduce((a, b) => a + b, 0);

export const duration = (ms: number) =>
  `${Math.floor(ms / HOUR)}h ${Math.floor((ms % HOUR) / 60000)}m`;
export const stopwatch = (ms: number) =>
  [ms / HOUR, (ms / 60000) % 60, (ms / 1000) % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
export const fmt = (t: number, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", o).format(t);
export const clock = (t: number, f: "12" | "24") =>
  fmt(t, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: f === "12" ? "h12" : "h23",
  });

/** Stretches inside [from, to) with nothing logged, counted from the first day the app has data. */
export function gaps(
  sessions: Session[],
  from: number,
  to: number,
  now: number,
  appUse: { start: number }[] = [],
) {
  const first = Math.min(
    now,
    ...sessions.map((s) => s.start),
    ...appUse.map((u) => u.start),
  );
  const end = Math.min(to, now);
  let cursor = Math.max(from, startOfDay(first));
  const out: [number, number][] = [];
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    if (s.start >= end) break;
    if (s.start > cursor) out.push([cursor, s.start]);
    cursor = Math.max(cursor, s.end ?? now);
  }
  if (end > cursor) out.push([cursor, end]);
  return out;
}
export const length = (list: [number, number][]) =>
  list.reduce((n, [a, b]) => n + b - a, 0);

export const appTime = (
  appUse: { start: number; end: number }[],
  from: number,
  to: number,
) =>
  appUse.reduce(
    (n, u) => n + Math.max(0, Math.min(u.end, to) - Math.max(u.start, from)),
    0,
  );

/** yyyy-mm-dd of each day in the month starting at month that has an entry */
export function markedDays(sessions: Session[], month: number, now: number) {
  const days = new Set<string>();
  const nextMonth = addMonths(month, 1);
  for (const s of sessions) {
    const end = Math.min(s.end ?? now, nextMonth);
    for (
      let d = startOfDay(Math.max(s.start, month));
      d < end;
      d = startOfDay(addDays(d, 1))
    )
      days.add(isoDay(d));
  }
  return days;
}

/** Sessions plus a pseudo-session for every unlogged stretch, so views can draw them alike */
export const withGaps = (
  sessions: Session[],
  from: number,
  to: number,
  now: number,
  appUse: { start: number }[],
): Session[] => [
  ...sessions,
  ...gaps(sessions, from, to, now, appUse).map(([a, b]) => ({
    id: `gap-${a}`,
    areaId: "unlogged",
    start: a,
    end: b,
  })),
];
