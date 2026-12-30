import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { Breakdown, TimeChart } from "@/components/charts";
import { useData, useNow } from "@/lib/store";
import { addDays, duration, fmt, range, sum, totals } from "@/lib/time";

export default function Home() {
  const { settings, sessions } = useData();
  const now = useNow();
  const [from, to] = range("week", now, settings.weekStartsOn);
  const week = totals(sessions, from, to, now);
  const logged = sum(week);
  // Compare with last week up to the same point, so a half-finished week is fair
  const lastSoFar = sum(totals(sessions, addDays(from, -7), addDays(now, -7), now));
  const top = [...settings.areas].sort((a, b) => (week[b.id] ?? 0) - (week[a.id] ?? 0))[0];
  const running = sessions.find((s) => s.end === null);
  const active = settings.areas.find((a) => a.id === running?.areaId);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(from, i);
    return { label: fmt(d, { weekday: "short" }), from: d, to: addDays(d, 1) };
  });
  const stats = [
    { label: "logged this week", value: duration(logged) },
    { label: "of 168 hours accounted for", value: `${Math.round((logged / (to - from)) * 100)}%` },
    { label: lastSoFar <= logged ? "more than this time last week" : "less than this time last week", value: duration(Math.abs(logged - lastSoFar)) },
    { label: "most time this week", value: logged && top ? top.name : "None yet" },
  ];

  return (
    <>
      <PageHeader eyebrow={`${fmt(from, { month: "short", day: "numeric" })} to ${fmt(to - 1, { month: "short", day: "numeric" })}`} title="Your week so far" />
      {active && (
        <Link to="/tasks" className="mb-4 block rounded-2xl bg-gradient-primary p-4 font-medium text-primary-foreground shadow-soft">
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
          <h2 className="mb-4 text-2xl">Day by day</h2>
          <TimeChart type="bar" areas={settings.areas} sessions={sessions} buckets={days} now={now} />
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="mb-4 text-2xl">By area</h2>
          <Breakdown areas={settings.areas} values={week} />
        </section>
      </div>
    </>
  );
}
