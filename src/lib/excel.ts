import ExcelJS from "exceljs";
import { OTHER, nameOf, type Data } from "./store";
import { saveFile } from "./save";
import { addDays, fmt, gaps, length, startOfDay, sum, totals } from "./time";

const DAY = 86_400_000;

/** Summary, one row per day, and every logged or unlogged stretch in [from, to). */
export async function exportExcel(
  { settings, sessions, appUse = [] }: Data,
  from: number,
  to: number,
) {
  const now = Date.now();
  const areas = [...settings.areas, OTHER];
  const book = new ExcelJS.Workbook();
  const sheet = (name: string, headers: string[]) => {
    const s = book.addWorksheet(name, {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    s.addRow(headers).font = { bold: true };
    s.columns.forEach((c) => {
      c.width = 16;
    });
    return s;
  };
  const summary = sheet("Summary", ["Area", "Time (h:mm)", "Share"]);
  const daily = sheet("Daily", [
    "Date",
    ...areas.map((a) => a.name),
    "Unlogged",
    "Total",
    "App open",
  ]);
  const timeline = sheet("Timeline", [
    "Date",
    "From",
    "To",
    "Duration (h:mm)",
    "Area",
  ]);
  const use = appUse.map((u) => ({ ...u, id: "", areaId: "app" }));
  const sums: Record<string, number> = {};
  const add = (id: string, ms: number) => {
    sums[id] = (sums[id] ?? 0) + ms;
  };
  const time = (t: number) =>
    fmt(t, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });

  const firstGap = gaps(sessions, from, to, now, appUse);
  const first = Math.min(
    ...firstGap.map((g) => g[0]),
    ...sessions.map((s) => Math.max(s.start, from)),
  );
  for (
    let d = startOfDay(Math.max(from, Number.isFinite(first) ? first : now));
    d < Math.min(to, now);
    d = addDays(d, 1)
  ) {
    const next = addDays(d, 1);
    const day = fmt(d, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    });
    const t = totals(sessions, d, next, now);
    const free = gaps(sessions, d, next, now, appUse);
    areas.forEach((a) => add(a.id, t[a.id] ?? 0));
    add("free", length(free));
    daily.addRow([
      day,
      ...areas.map((a) => (t[a.id] ?? 0) / DAY),
      length(free) / DAY,
      (sum(t) + length(free)) / DAY,
      (totals(use, d, next, now).app ?? 0) / DAY,
    ]);
    const rows = [
      ...sessions.map((s) => ({
        a: Math.max(s.start, d),
        b: Math.min(s.end ?? now, next),
        name: nameOf(s, areas),
      })),
      ...free.map(([a, b]) => ({ a, b, name: "Unlogged" })),
    ]
      .filter((r) => r.b > r.a)
      .sort((x, y) => x.a - y.a);
    rows.forEach((r) =>
      timeline.addRow([
        day,
        time(r.a),
        r.b === next ? "24:00:00" : time(r.b),
        (r.b - r.a) / DAY,
        r.name,
      ]),
    );
  }
  const all = sum(sums);
  [
    ...areas.map((a) => [a.name, sums[a.id] ?? 0] as const),
    ["Unlogged", sums.free ?? 0] as const,
    ["Total", all] as const,
  ].forEach(([name, ms]) =>
    summary.addRow([name, ms / DAY, all ? ms / all : 0]),
  );

  summary.getColumn(2).numFmt = "[h]:mm";
  summary.getColumn(3).numFmt = "0.0%";
  for (let i = 2; i <= daily.columnCount; i++)
    daily.getColumn(i).numFmt = "[h]:mm";
  timeline.getColumn(4).numFmt = "[h]:mm:ss";

  const label = (t: number) =>
    fmt(t, { year: "numeric", month: "2-digit", day: "2-digit" }).replace(
      /\//g,
      "-",
    );
  await saveFile(
    `168hrs_${label(from)}_to_${label(to - 1)}.xlsx`,
    new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
}
