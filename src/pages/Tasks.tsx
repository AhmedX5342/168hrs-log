import { Play, Square } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { LifeAreaIcon } from "@/features/life-areas/icons";
import { tint } from "@/features/life-areas/colors";
import { start, stop, useData, useNow } from "@/lib/store";
import { duration, range, stopwatch, totals } from "@/lib/time";

export default function Tasks() {
  const { settings, sessions } = useData();
  const now = useNow();
  const today = totals(sessions, ...range("day", now, settings.weekStartsOn), now);
  const running = sessions.find((s) => s.end === null);

  return (
    <>
      <PageHeader title="Time areas" />
      {!settings.areas.length && <p className="text-muted-foreground">Add a time area in Settings to start tracking.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {settings.areas.map((a) => {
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
              <Button className="w-full rounded-full" variant={on ? "default" : "outline"} onClick={() => (on ? stop() : start(a.id))}>
                {on ? <><Square /> Stop</> : <><Play /> Start</>}
              </Button>
            </div>
          );
        })}
      </div>
    </>
  );
}
