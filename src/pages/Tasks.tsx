import { useState } from "react";
import { LayoutGrid, List, Play, Plus, Search, Square } from "lucide-react";
import { TimeRangeDialog } from "@/components/TimeRangeDialog";
import { Modal } from "@/components/Modal";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { LifeAreaIcon } from "@/features/life-areas/icons";
import { tint } from "@/features/life-areas/colors";
import {
  OTHER,
  SLEEP,
  addSession,
  logSleep,
  patch,
  start,
  stop,
  useData,
  useNow,
  type Area,
} from "@/lib/store";
import {
  clock,
  duration,
  gaps,
  length,
  range,
  stopwatch,
  totals,
} from "@/lib/time";

export default function Tasks() {
  const { settings, sessions, appUse = [] } = useData();
  /** area being logged by hand */
  const [logging, setLogging] = useState<{ id: string; name: string } | null>(
    null,
  );
  /** asking for the name of an "Other" entry, before starting a timer or logging by hand */
  const [naming, setNaming] = useState<"start" | "log" | null>(null);
  const [label, setLabel] = useState("");
  const [query, setQuery] = useState("");
  const view = settings.tasksView ?? "list";
  const now = useNow();
  const today = totals(
    sessions,
    ...range("day", now, settings.weekStartsOn),
    now,
  );
  const running = sessions.find((s) => s.end === null);
  const [from, to] = range("day", now, settings.weekStartsOn);
  const free = gaps(sessions, from, to, now, appUse);
  const appToday =
    totals(
      appUse.map((u) => ({ ...u, id: "", areaId: "app" })),
      from,
      to,
      now,
    ).app ?? 0;

  // Sleep is always offered, so a nap can be started even before any sleep is logged
  const areas = settings.areas.some((a) => a.id === SLEEP.id)
    ? settings.areas
    : [...settings.areas, SLEEP];
  const tasks = [...areas, OTHER]
    .map((area) => {
      const on = running?.areaId === area.id;
      const name = (area.id === OTHER.id && on && running?.label) || area.name;
      return { area, name, on, elapsed: on ? now - running!.start : 0 };
    })
    // The running task is pinned first; the rest keep the order set in Settings
    .sort((a, b) => Number(b.on) - Number(a.on));
  const found =
    view === "grid"
      ? tasks.filter((t) =>
          t.name.toLowerCase().includes(query.trim().toLowerCase()),
        )
      : tasks;

  const askName = (mode: "start" | "log") => {
    setLabel("");
    setNaming(mode);
  };
  const toggle = (area: Area, on: boolean) => {
    if (on) stop();
    else if (area.id === OTHER.id) askName("start");
    else start(area.id);
  };
  const logByHand = (area: Area) =>
    area.id === OTHER.id ? askName("log") : setLogging(area);

  const infoCards = (
    <>
      <div className="rounded-2xl border border-dashed bg-card p-5">
        <h2 className="text-xl">Unlogged today</h2>
        <p className="my-2 font-display text-4xl">{duration(length(free))}</p>
        <ul className="text-xs text-muted-foreground">
          {free
            .filter(([a, b]) => b - a >= 60000)
            .map(([a, b]) => (
              <li key={a}>
                {clock(a, settings.clockFormat)} to{" "}
                {b === now ? "now" : clock(b, settings.clockFormat)}
              </li>
            ))}
        </ul>
      </div>
      <div className="rounded-2xl border bg-card p-5">
        <h2 className="text-xl">App time</h2>
        <p className="my-2 font-display text-4xl">{duration(appToday)}</p>
        <p className="text-xs text-muted-foreground">
          On screen today. Tracked automatically and not counted in your totals.
        </p>
      </div>
    </>
  );

  return (
    <>
      <PageHeader
        title="Time areas"
        actions={(
          [
            ["list", "List view", List],
            ["grid", "Grid view", LayoutGrid],
          ] as const
        ).map(([v, name, Icon]) => (
          <Button
            key={v}
            size="icon"
            variant={view === v ? "default" : "outline"}
            aria-label={name}
            title={name}
            aria-pressed={view === v}
            onClick={() => patch({ tasksView: v })}
          >
            <Icon />
          </Button>
        ))}
      />
      {!settings.areas.some((a) => a.id !== SLEEP.id) && (
        <p className="mb-3 text-muted-foreground">
          Add a time area in Settings to start tracking.
        </p>
      )}
      {view === "list" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {found.map(({ area, name, on, elapsed }) => (
            <div
              key={area.id}
              className="rounded-2xl border bg-card p-5 shadow-soft"
              style={on ? { borderColor: area.color } : undefined}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex size-10 items-center justify-center rounded-xl"
                  style={{ background: tint(area.color), color: area.color }}
                >
                  <LifeAreaIcon icon={area.icon} className="size-5" />
                </div>
                <div>
                  <h2 className="text-xl">{name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {duration(today[area.id] ?? 0)} today
                  </p>
                </div>
              </div>
              <p className="my-4 font-display text-4xl tabular-nums">
                {stopwatch(elapsed)}
              </p>
              <div className="flex gap-2">
                <Button
                  className="flex-1 rounded-full"
                  variant={on ? "default" : "outline"}
                  onClick={() => toggle(area, on)}
                >
                  {on ? <Square /> : <Play />} {on ? "Stop" : "Start"}
                </Button>
                <Button
                  className="rounded-full"
                  variant="outline"
                  onClick={() => logByHand(area)}
                >
                  <Plus /> Log
                </Button>
              </div>
            </div>
          ))}
          {infoCards}
        </div>
      ) : (
        <>
          <div className="relative mb-3 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search tasks"
              placeholder="Search tasks"
              className="rounded-full pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {!found.length && (
            <p className="mb-3 text-sm text-muted-foreground">
              No tasks match your search.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {found.map(({ area, name, on, elapsed }) => (
              <div
                key={area.id}
                className="flex aspect-square min-w-0 flex-col items-center justify-between rounded-2xl border bg-card p-3 text-center shadow-soft"
                style={on ? { borderColor: area.color } : undefined}
              >
                <div
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: tint(area.color), color: area.color }}
                >
                  <LifeAreaIcon icon={area.icon} className="size-4" />
                </div>
                <div className="w-full min-w-0">
                  <h2 className="truncate text-lg">{name}</h2>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {on
                      ? stopwatch(elapsed)
                      : `${duration(today[area.id] ?? 0)} today`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="icon"
                    className="rounded-full"
                    variant={on ? "default" : "outline"}
                    aria-label={`${on ? "Stop" : "Start"} ${name}`}
                    onClick={() => toggle(area, on)}
                  >
                    {on ? <Square /> : <Play />}
                  </Button>
                  <Button
                    size="icon"
                    className="rounded-full"
                    variant="outline"
                    aria-label={`Log ${name}`}
                    onClick={() => logByHand(area)}
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">{infoCards}</div>
        </>
      )}
      {naming && (
        <Modal onClose={() => setNaming(null)}>
          {(close) => (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const name = label.trim();
                if (!name) return;
                if (naming === "start") start(OTHER.id, name);
                else setLogging({ id: OTHER.id, name });
                setNaming(null);
              }}
            >
              <h2 className="text-2xl">What are you doing?</h2>
              <Input
                autoFocus
                required
                maxLength={40}
                aria-label="Task name"
                placeholder="Task name"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit">
                  {naming === "start" ? "Start" : "Next"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      )}
      {logging && (
        <TimeRangeDialog
          title={`Log ${logging.name}`}
          askDate
          onClose={() => setLogging(null)}
          onSave={(a, b) =>
            logging.id === SLEEP.id
              ? logSleep(a, b)
              : addSession(
                  logging.id,
                  a,
                  b,
                  logging.id === OTHER.id ? logging.name : undefined,
                )
          }
        />
      )}
    </>
  );
}
