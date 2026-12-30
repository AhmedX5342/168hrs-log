import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, Trash2 } from "lucide-react";
import { ExportDialog } from "@/components/ExportDialog";
import { PageHeader } from "@/components/PageHeader";
import { Breakdown, TimeChart, type Bucket } from "@/components/charts";
import { TimeViews, ViewToggle } from "@/components/TimeViews";
import { Button } from "@/components/ui/button";
import { OTHER, UNLOGGED, nameOf, patch, removeSession, useData, useNow } from "@/lib/store";
import { addDays, appTime, clock, duration, fmt, range, shift, sum, totals, withGaps, type Period } from "@/lib/time";

export default function Analytics() {
  const { settings, sessions, appUse = [] } = useData();
  const [exporting, setExporting] = useState(false);
  const now = useNow();
  const [period, setPeriod] = useState<Period>("week");
  const [date, setDate] = useState(Date.now);
  const [from, to] = range(period, date, settings.weekStartsOn);
  const all = withGaps(sessions, from, to, now, appUse);
  const values = totals(all, from, to, now);
  const { unlogged = 0 } = values;
  const areas = [...settings.areas, OTHER, UNLOGGED];
  const view = settings.analyticsView ?? (period === "day" ? "timeline" : "bar");

  // Trend: the last 12 days, weeks or months ending at the selected one
  const trend: Bucket[] = Array.from({ length: 12 }, (_, i) => {
    const [f, t] = range(period, shift(period, from, i - 11), settings.weekStartsOn);
    return { label: fmt(f, period === "month" ? { month: "short" } : { month: "short", day: "numeric" }), from: f, to: t };
  });
  // Inside the period: each day of the week or month
  const days: Bucket[] = [];
  for (let d = from; d < to; d = addDays(d, 1))
    days.push({ label: fmt(d, period === "week" ? { weekday: "short" } : { day: "numeric" }), from: d, to: addDays(d, 1) });

  const list = sessions.filter((s) => s.start < to && (s.end ?? now) > from).sort((a, b) => a.start - b.start);
  const title =
    period === "month" ? fmt(from, { month: "long", year: "numeric" })
    : period === "day" ? fmt(from, { weekday: "long", month: "short", day: "numeric", year: "numeric" })
    : `${fmt(from, { month: "short", day: "numeric" })} to ${fmt(to - 1, { month: "short", day: "numeric", year: "numeric" })}`;

  return (
    <>
      <PageHeader title="Analytics" actions={(["day", "week", "month"] as const).map((p) => (
        <Button key={p} className="rounded-full capitalize" variant={p === period ? "default" : "outline"} onClick={() => setPeriod(p)}>{p}</Button>
      ))} />
      <div className="mb-4 flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Previous" onClick={() => setDate(shift(period, from, -1))}><ChevronLeft /></Button>
        <div className="text-center">
          <p className="font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{duration(sum(values) - unlogged)} logged, {duration(unlogged)} unlogged, {duration(appTime(appUse, from, to))} app time</p>
        </div>
        <Button variant="outline" size="icon" aria-label="Next" disabled={to > now} onClick={() => setDate(shift(period, from, 1))}><ChevronRight /></Button>
      </div>

      <div className="mb-4 flex justify-end">
        <Button variant="outline" onClick={() => setExporting(true)}><Download /> Export to Excel</Button>
      </div>
      {exporting && <ExportDialog onClose={() => setExporting(false)} />}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-2xl">Hours per area</h2>
          <Breakdown areas={areas} values={values} />
        </section>
        <section className="rounded-2xl border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl">{period === "day" ? "How the day went" : "Day by day"}</h2>
            <ViewToggle view={view} onChange={(v) => patch({ analyticsView: v })} />
          </div>
          <TimeViews view={view} areas={areas} sessions={all} days={period === "day" ? [{ label: title, from, to }] : days}
            values={values} now={now} clockFormat={settings.clockFormat} />
          {period === "day" && (
              <ul className="mt-4 divide-y">
                {list.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2 text-sm">
                    <span className="size-3 rounded-full" style={{ background: areas.find((a) => a.id === s.areaId)?.color }} />
                    <span className="flex-1 font-medium">{nameOf(s, settings.areas)}</span>
                    <span className="text-muted-foreground">
                      {clock(s.start, settings.clockFormat)} to {s.end ? clock(s.end, settings.clockFormat) : "now"}
                    </span>
                    <Button variant="ghost" size="icon" aria-label="Delete entry" onClick={() => window.confirm("Delete this entry?") && removeSession(s.id)}><Trash2 /></Button>
                  </li>
                ))}
              </ul>
          )}
        </section>
        <section className="rounded-2xl border bg-card p-5 lg:col-span-3">
          <h2 className="mb-4 text-2xl">Change over the last 12 {period}s</h2>
          <TimeChart type="line" areas={[...settings.areas, OTHER]} sessions={sessions} buckets={trend} now={now} />
        </section>
      </div>
    </>
  );
}
