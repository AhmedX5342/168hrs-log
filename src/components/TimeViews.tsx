import { BarChart3, CalendarDays, GanttChart, PieChart } from "lucide-react";
import { DayChart, TimeChart, type Bucket } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { nameOf, type Area, type Session, type View } from "@/lib/store";
import { clock, duration, fmt } from "@/lib/time";

const VIEWS = [
  ["bar", "Bar chart", BarChart3],
  ["pie", "Pie chart", PieChart],
  ["timeline", "Timeline", GanttChart],
  ["schedule", "Schedule", CalendarDays],
] as const;

export function ViewToggle({
  view,
  onChange,
  only,
}: {
  view: View;
  onChange: (v: View) => void;
  only?: View[];
}) {
  return (
    <div className="flex gap-1" role="group" aria-label="View">
      {VIEWS.filter(([v]) => !only || only.includes(v)).map(
        ([v, label, Icon]) => (
          <Button
            key={v}
            size="icon"
            variant={view === v ? "default" : "outline"}
            aria-label={label}
            title={label}
            aria-pressed={view === v}
            onClick={() => onChange(v)}
          >
            <Icon />
          </Button>
        ),
      )}
    </div>
  );
}

interface Props {
  view: View;
  areas: Area[];
  sessions: Session[];
  days: Bucket[];
  values: Record<string, number>;
  now: number;
  clockFormat: "12" | "24";
}

export function TimeViews({
  view,
  areas,
  sessions,
  days,
  values,
  now,
  clockFormat,
}: Props) {
  if (view === "pie" || (view === "bar" && days.length === 1))
    return <DayChart type={view} areas={areas} values={values} />;
  if (view === "bar")
    return (
      <TimeChart
        type="bar"
        areas={areas}
        sessions={sessions}
        buckets={days}
        now={now}
      />
    );

  const single = days.length === 1;
  /** Each session clipped to one day, positioned as percentages of that day */
  const blocks = ({ from, to }: Bucket) =>
    sessions.flatMap((s) => {
      const a = Math.max(s.start, from),
        b = Math.min(s.end ?? now, to);
      if (b <= a) return [];
      const name = nameOf(s, areas);
      return [
        {
          id: s.id,
          name,
          gap: s.areaId === "unlogged",
          color: areas.find((x) => x.id === s.areaId)?.color,
          title: `${name}: ${clock(a, clockFormat)} to ${clock(b, clockFormat)} (${duration(b - a)})`,
          at: ((a - from) / (to - from)) * 100,
          size: ((b - a) / (to - from)) * 100,
        },
      ];
    });
  const dayName = (d: Bucket) =>
    fmt(d.from, days.length > 7 ? { day: "numeric" } : { weekday: "short" });
  const hour = (h: number) =>
    clock(new Date(2000, 0, 1, h).getTime(), clockFormat);
  const legend = (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {areas
        .filter((a) => values[a.id])
        .map((a) => (
          <li key={a.id} className="flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ background: a.color }}
            />
            {a.name}
          </li>
        ))}
    </ul>
  );

  if (view === "timeline")
    return (
      <>
        <div className={days.length > 7 ? "space-y-0.5" : "space-y-1.5"}>
          {days.map((d) => (
            <div key={d.from} className="flex items-center gap-2">
              {!single && (
                <span className="w-8 shrink-0 text-xs text-muted-foreground">
                  {dayName(d)}
                </span>
              )}
              <div
                className={`relative min-w-0 flex-1 overflow-hidden rounded bg-muted ${single ? "h-10" : days.length > 7 ? "h-3" : "h-6"}`}
              >
                {blocks(d).map((b) => (
                  <div
                    key={b.id}
                    title={b.title}
                    className="absolute inset-y-0"
                    style={{
                      left: `${b.at}%`,
                      width: `${b.size}%`,
                      background: b.color,
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div
          className={`mt-1 flex justify-between text-[10px] text-muted-foreground ${single ? "" : "pl-10"}`}
        >
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h}>
              {h === 24 && clockFormat === "24" ? "24:00" : hour(h)}
            </span>
          ))}
        </div>
        {legend}
      </>
    );

  const gap = days.length > 7 ? "gap-px" : "gap-1";
  return (
    <>
      {!single && (
        <div
          className={`mb-1 flex pl-14 text-center text-[10px] text-muted-foreground ${gap}`}
        >
          {days.map((d, i) => (
            <span key={d.from} className="min-w-0 flex-1">
              {days.length > 7 && i % 5 ? "" : dayName(d)}
            </span>
          ))}
        </div>
      )}
      <div className="max-h-[32rem] overflow-y-auto">
        <div className="flex" style={{ height: 24 * 36 }}>
          <div className="w-14 shrink-0 text-[10px] text-muted-foreground">
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} className="h-9 border-t pr-1">
                {hour(h)}
              </div>
            ))}
          </div>
          <div className={`flex min-w-0 flex-1 ${gap}`}>
            {days.map((d) => (
              <div
                key={d.from}
                className="relative min-w-0 flex-1"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px 36px)",
                }}
              >
                {blocks(d).map((b) => (
                  <div
                    key={b.id}
                    title={b.title}
                    className={`absolute inset-x-0 overflow-hidden rounded px-1 text-[11px] leading-4 ${b.gap ? "text-muted-foreground" : "font-medium text-white"}`}
                    style={{
                      top: `${b.at}%`,
                      height: `${b.size}%`,
                      background: b.color,
                    }}
                  >
                    {days.length <= 7 && b.size * 8.64 >= 16 ? b.name : ""}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      {legend}
    </>
  );
}
