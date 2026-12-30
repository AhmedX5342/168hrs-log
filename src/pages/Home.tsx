import { Link } from "react-router-dom";
import { BarChart3, PieChart } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Breakdown, DayChart } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { patch, useData, useNow } from "@/lib/store";
import { addDays, duration, fmt, range, sum, totals } from "@/lib/time";

export default function Home() {
  const { settings, sessions } = useData();
  const now = useNow();
  const [from, to] = range("day", now, settings.weekStartsOn);
  const today = totals(sessions, from, to, now);
  const logged = sum(today);
  // Compare with yesterday up to the same time, so a half-finished day is fair
  const lastSoFar = sum(totals(sessions, addDays(from, -1), addDays(now, -1), now));
  const top = [...settings.areas].sort((a, b) => (today[b.id] ?? 0) - (today[a.id] ?? 0))[0];
  const running = sessions.find((s) => s.end === null);
  const active = settings.areas.find((a) => a.id === running?.areaId);
  const chart = settings.homeChart ?? "bar";
  const stats = [
    { label: "logged today", value: duration(logged) },
    { label: "of today accounted for", value: `${Math.round((logged / (to - from)) * 100)}%` },
    { label: lastSoFar <= logged ? "more than this time yesterday" : "less than this time yesterday", value: duration(Math.abs(logged - lastSoFar)) },
    { label: "most time today", value: logged && top ? top.name : "None yet" },
  ];

  return (
    <>
      <PageHeader eyebrow={fmt(from, { weekday: "long", month: "short", day: "numeric" })} title="Your day so far" />
      {active && (
        <Link to="/tasks" className="mb-4 block animate-in fade-in-0 slide-in-from-top-2 duration-300 rounded-2xl bg-gradient-primary p-4 font-medium text-primary-foreground shadow-soft">
          Tracking {active.name} for {duration(now - running!.start)}
        </Link>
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
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-2xl">Today</h2>
            <div className="flex gap-1" role="group" aria-label="Chart type">
              {([["bar", "Bar chart", BarChart3], ["pie", "Pie chart", PieChart]] as const).map(([type, label, Icon]) => (
                <Button key={type} size="icon" variant={chart === type ? "default" : "outline"} aria-label={label} title={label}
                  aria-pressed={chart === type} onClick={() => patch({ homeChart: type })}><Icon /></Button>
              ))}
            </div>
          </div>
          <div key={chart} className="animate-in fade-in-0 zoom-in-95 duration-300">
            <DayChart type={chart} areas={settings.areas} values={today} />
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-2xl">By area</h2>
          <Breakdown areas={settings.areas} values={today} />
        </section>
      </div>
    </>
  );
}
