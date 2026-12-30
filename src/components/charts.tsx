import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Area, Session } from "@/lib/store";
import { HOUR, duration, sum, totals } from "@/lib/time";

export interface Bucket {
  label: string;
  from: number;
  to: number;
}

const rows = (sessions: Session[], buckets: Bucket[], now: number) =>
  buckets.map((b) => {
    const t = totals(sessions, b.from, b.to, now);
    return {
      label: b.label,
      ...Object.fromEntries(
        Object.entries(t).map(([k, v]) => [k, +(v / HOUR).toFixed(2)]),
      ),
    };
  });

const tooltip = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    fontSize: 12,
  },
  formatter: (v: number) => `${v}h`,
  cursor: { fill: "var(--muted)" },
};

export function TimeChart({
  type,
  areas,
  sessions,
  buckets,
  now,
}: {
  type: "bar" | "line";
  areas: Area[];
  sessions: Session[];
  buckets: Bucket[];
  now: number;
}) {
  const Chart = type === "bar" ? BarChart : LineChart;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <Chart
        data={rows(sessions, buckets, now)}
        margin={{ left: -20, right: 8 }}
      >
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          fontSize={11}
          stroke="var(--muted-foreground)"
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={11}
          stroke="var(--muted-foreground)"
          unit="h"
        />
        <Tooltip {...tooltip} />
        {areas.map((a) =>
          type === "bar" ? (
            <Bar
              key={a.id}
              dataKey={(r) => r[a.id] ?? 0}
              name={a.name}
              stackId="t"
              fill={a.color}
            />
          ) : (
            <Line
              key={a.id}
              dataKey={(r) => r[a.id] ?? 0}
              name={a.name}
              stroke={a.color}
              strokeWidth={2}
              dot={false}
              type="monotone"
            />
          ),
        )}
      </Chart>
    </ResponsiveContainer>
  );
}

/** One period's time per area, as columns or as a pie */
export function DayChart({
  type,
  areas,
  values,
}: {
  type: "bar" | "pie";
  areas: Area[];
  values: Record<string, number>;
}) {
  const data = areas
    .filter((a) => values[a.id])
    .map((a) => ({ name: a.name, color: a.color, ms: values[a.id] }));
  if (!data.length)
    return (
      <p className="text-sm text-muted-foreground">
        Nothing to show yet. Start a timer on the Tasks page.
      </p>
    );
  const tip = {
    ...tooltip,
    formatter: (ms: number) => duration(ms),
    itemStyle: { color: "var(--popover-foreground)" },
  };
  // Animation is off because the data changes every second while a timer runs
  return (
    <ResponsiveContainer width="100%" height={260}>
      {type === "bar" ? (
        <BarChart
          data={data.map((d) => ({ ...d, hours: d.ms / HOUR }))}
          margin={{ left: -20, right: 8 }}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="name"
            tickLine={false}
            fontSize={11}
            stroke="var(--muted-foreground)"
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            fontSize={11}
            stroke="var(--muted-foreground)"
            unit="h"
          />
          <Tooltip
            {...tip}
            formatter={(hours: number) => [duration(hours * HOUR), "Time"]}
          />
          <Bar
            dataKey="hours"
            radius={[8, 8, 0, 0]}
            maxBarSize={56}
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Bar>
        </BarChart>
      ) : (
        <PieChart>
          <Pie
            data={data}
            dataKey="ms"
            nameKey="name"
            outerRadius="85%"
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip {...tip} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      )}
    </ResponsiveContainer>
  );
}

export function Breakdown({
  areas,
  values,
}: {
  areas: Area[];
  values: Record<string, number>;
}) {
  const total = sum(values);
  if (!total)
    return (
      <p className="text-sm text-muted-foreground">
        No time logged here. Start a timer on the Tasks page.
      </p>
    );
  return (
    <ul className="space-y-3">
      {[...areas]
        .sort((a, b) => (values[b.id] ?? 0) - (values[a.id] ?? 0))
        .map((a) => (
          <li key={a.id}>
            <div className="mb-1 flex justify-between text-sm">
              <span className="font-medium">{a.name}</span>
              <span className="text-muted-foreground">
                {duration(values[a.id] ?? 0)} (
                {Math.round(((values[a.id] ?? 0) / total) * 100)}%)
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${((values[a.id] ?? 0) / total) * 100}%`,
                  background: a.color,
                }}
              />
            </div>
          </li>
        ))}
    </ul>
  );
}
