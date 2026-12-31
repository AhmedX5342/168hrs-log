import { Link } from "react-router-dom";
import { Square } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Breakdown } from "@/components/charts";
import { TimeViews, ViewToggle } from "@/components/TimeViews";
import {
  OTHER,
  UNLOGGED,
  nameOf,
  patch,
  stop,
  useData,
  useNow,
} from "@/lib/store";
import {
  addDays,
  duration,
  appTime,
  fmt,
  range,
  sum,
  totals,
  withGaps,
} from "@/lib/time";

export default function Home() {
  const { settings, sessions, appUse = [] } = useData();
  const now = useNow();
  const [from, to] = range("day", now, settings.weekStartsOn);
  const today = totals(sessions, from, to, now);
  const logged = sum(today);
  const all = withGaps(sessions, from, to, now, appUse);
  const shown = totals(all, from, to, now);
  const areas = [...settings.areas, OTHER, UNLOGGED];
  const running = sessions.find((s) => s.end === null);
  const view = settings.homeChart ?? "bar";
  const stats = [
    { label: "logged today", value: duration(logged) },
    { label: "unlogged today", value: duration(shown.unlogged ?? 0) },
    { label: "app time today", value: duration(appTime(appUse, from, to)) },
    {
      label: "of today accounted for",
      value: `${Math.round((logged / (to - from)) * 100)}%`,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={fmt(from, { weekday: "long", month: "short", day: "numeric" })}
        title="Your day so far"
      />
      {running && (
        <div className="mb-4 flex animate-in items-center gap-3 fade-in-0 slide-in-from-top-2 rounded-2xl bg-gradient-primary p-3 font-medium text-primary-foreground shadow-soft duration-300">
          <Link to="/tasks" className="min-w-0 flex-1 px-1">
            Tracking {nameOf(running, settings.areas)} for{" "}
            {duration(now - running.start)}
          </Link>
          <button
            type="button"
            onClick={stop}
            className="flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-background px-4 text-sm text-foreground transition active:scale-95"
          >
            <Square className="size-4" /> Stop
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-4">
            <div className="font-display text-3xl">{s.value}</div>
            <div className="mt-1 text-xs text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl">Today</h2>
            <ViewToggle view={view} onChange={(v) => patch({ homeChart: v })} />
          </div>
          <div
            key={view}
            className="animate-in fade-in-0 zoom-in-95 duration-300"
          >
            <TimeViews
              view={view}
              areas={areas}
              sessions={all}
              days={[{ label: "Today", from, to }]}
              values={shown}
              now={now}
              clockFormat={settings.clockFormat}
            />
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-2xl">By area</h2>
          <Breakdown areas={areas} values={shown} />
        </section>
      </div>
    </>
  );
}
