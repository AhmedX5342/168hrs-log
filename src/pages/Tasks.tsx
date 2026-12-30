import { useState } from "react";
import { Play, Plus, Square } from "lucide-react";
import { TimeRangeDialog } from "@/components/TimeRangeDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { LifeAreaIcon } from "@/features/life-areas/icons";
import { tint } from "@/features/life-areas/colors";
import { SLEEP, addSession, logSleep, start, stop, useData, useNow } from "@/lib/store";
import { clock, duration, gaps, length, range, stopwatch, totals } from "@/lib/time";

export default function Tasks() {
  const { settings, sessions, appUse = [] } = useData();
  /** area being logged by hand */
  const [logging, setLogging] = useState<{ id: string; name: string } | null>(null);
  const now = useNow();
  const today = totals(sessions, ...range("day", now, settings.weekStartsOn), now);
  const running = sessions.find((s) => s.end === null);
  const [from, to] = range("day", now, settings.weekStartsOn);
  const free = gaps(sessions, from, to, now, appUse);
  const appToday = totals(appUse.map((u) => ({ ...u, id: "", areaId: "app" })), from, to, now).app ?? 0;

  return (
    <>
      <PageHeader title="Time areas" />
      {!settings.areas.length && <p className="text-muted-foreground">Add a time area in Settings to start tracking.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {settings.areas.filter((a) => a.id !== SLEEP.id).map((a) => {
          const on = running?.areaId === a.id;
          return (
            <div key={a.id} className="rounded-2xl border bg-card p-5 shadow-soft" style={on ? { borderColor: a.color } : undefined}>
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl" style={{ background: tint(a.color), color: a.color }}>
                  <LifeAreaIcon icon={a.icon} className="size-5" />
                </div>
                <div>
                  <h2 className="text-xl">{a.name}</h2>
                  <p className="text-xs text-muted-foreground">{duration(today[a.id] ?? 0)} today</p>
                </div>
              </div>
              <p className="my-4 font-display text-4xl tabular-nums">{stopwatch(on ? now - running.start : 0)}</p>
              <div className="flex gap-2">
              <Button className="flex-1 rounded-full" variant={on ? "default" : "outline"} onClick={() => (on ? stop() : start(a.id))}>
                {on ? <><Square /> Stop</> : <><Play /> Start</>}
              </Button>
              <Button className="rounded-full" variant="outline" onClick={() => setLogging(a)}><Plus /> Log</Button>
              </div>
            </div>
          );
        })}
        <div className="rounded-2xl border border-dashed bg-card p-5">
          <h2 className="text-xl">Unlogged today</h2>
          <p className="my-2 font-display text-4xl">{duration(length(free))}</p>
          <ul className="text-xs text-muted-foreground">
            {free.filter(([a, b]) => b - a >= 60000).map(([a, b]) => (
              <li key={a}>{clock(a, settings.clockFormat)} to {b === now ? "now" : clock(b, settings.clockFormat)}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <h2 className="text-xl">App time</h2>
          <p className="my-2 font-display text-4xl">{duration(appToday)}</p>
          <p className="text-xs text-muted-foreground">On screen today. Tracked automatically and not counted in your totals.</p>
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <h2 className="text-xl">Sleep</h2>
          <p className="my-2 font-display text-4xl">{duration(today[SLEEP.id] ?? 0)}</p>
          <Button variant="outline" className="rounded-full" onClick={() => setLogging(SLEEP)}><Plus /> Log sleep</Button>
        </div>
      </div>
      {logging && (
        <TimeRangeDialog title={`Log ${logging.name}`} askDate onClose={() => setLogging(null)}
          onSave={(a, b) => (logging.id === SLEEP.id ? logSleep(a, b) : addSession(logging.id, a, b))} />
      )}
    </>
  );
}
