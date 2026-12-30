import { useState, type FormEvent } from "react";
import { CalendarDays, Pencil, Trash2, X } from "lucide-react";
import { Calendar } from "@/components/Calendar";
import { DateField, isoDay } from "@/components/DateField";
import { Modal } from "@/components/Modal";
import { TimeField, toTime, type TimeValue } from "@/components/TimeField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  OTHER,
  nameOf,
  removeSession,
  updateSession,
  useData,
  type Session,
} from "@/lib/store";
import {
  addDays,
  addMonths,
  clock,
  duration,
  fmt,
  startOfDay,
} from "@/lib/time";

/** A year can hold thousands of entries, so they are shown a page at a time */
const PAGE = 100;

/**
 * Entries newest first, each of which can be edited or deleted. Shows those touching [from, to),
 * or those touching one day picked from the calendar, which may be outside that period.
 */
export function LogsDialog({
  title,
  from,
  to,
  onClose,
}: {
  title: string;
  from: number;
  to: number;
  onClose: () => void;
}) {
  const { settings, sessions } = useData();
  const [editing, setEditing] = useState<Session | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [month, setMonth] = useState(() =>
    addMonths(startOfDay(Math.min(to - 1, Date.now())), 0),
  );
  const now = Date.now();
  const pickedStart = picked ? new Date(`${picked}T00:00`).getTime() : null;
  const [first, last] =
    pickedStart === null
      ? [from, to]
      : [pickedStart, startOfDay(addDays(pickedStart, 1))];
  const list = sessions
    .filter((s) => s.start < last && (s.end ?? now) > first)
    .sort((a, b) => b.start - a.start);

  // Days of the visible month that have entries
  const marked = new Set<string>();
  if (calendarOpen) {
    const nextMonth = addMonths(month, 1);
    for (const s of sessions) {
      const end = Math.min(s.end ?? now, nextMonth);
      for (
        let d = startOfDay(Math.max(s.start, month));
        d < end;
        d = startOfDay(addDays(d, 1))
      )
        marked.add(isoDay(d));
    }
  }
  const pick = (day: string | null) => {
    setPicked(day);
    setShown(PAGE);
  };
  const heading =
    pickedStart === null
      ? title
      : fmt(pickedStart, {
          weekday: "long",
          month: "short",
          day: "numeric",
          year: "numeric",
        });
  const areas = [...settings.areas, OTHER];

  const days = new Map<string, Session[]>();
  for (const s of list.slice(0, shown)) {
    const day = fmt(s.start, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    days.set(day, [...(days.get(day) ?? []), s]);
  }
  const endText = (s: Session) => {
    if (s.end === null) return "now";
    const otherDay = isoDay(s.end) !== isoDay(s.start);
    return `${otherDay ? `${fmt(s.end, { month: "short", day: "numeric" })}, ` : ""}${clock(s.end, settings.clockFormat)}`;
  };

  return (
    <>
      <Modal onClose={onClose} className="w-[min(92vw,34rem)]">
        {(close) => (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl">Edit logs</h2>
              <p className="text-sm text-muted-foreground">
                {heading}, {list.length}{" "}
                {list.length === 1 ? "entry" : "entries"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                aria-expanded={calendarOpen}
                onClick={() => setCalendarOpen(!calendarOpen)}
              >
                <CalendarDays />{" "}
                {calendarOpen ? "Hide calendar" : "Search by date"}
              </Button>
              {picked && (
                <Button variant="ghost" onClick={() => pick(null)}>
                  <X /> Clear date
                </Button>
              )}
            </div>
            {calendarOpen && (
              <div className="animate-in fade-in-0 slide-in-from-top-2 duration-200">
                <Calendar
                  month={month}
                  onMonthChange={setMonth}
                  selected={picked}
                  marked={marked}
                  weekStartsOn={settings.weekStartsOn}
                  onPick={(day) => pick(day === picked ? null : day)}
                />
              </div>
            )}
            {!list.length && (
              <p className="text-sm text-muted-foreground">
                {picked
                  ? "No entries on this date. Days with entries have a dot."
                  : "No entries here. Log time on the Tasks page."}
              </p>
            )}
            {[...days].map(([day, entries]) => (
              <section key={day}>
                <h3 className="text-sm font-medium text-muted-foreground">
                  {day}
                </h3>
                <ul className="divide-y">
                  {entries.map((s) => {
                    const name = nameOf(s, settings.areas);
                    const when = `${clock(s.start, settings.clockFormat)} to ${endText(s)}`;
                    return (
                      <li
                        key={s.id}
                        className="flex items-center gap-3 py-2 text-sm"
                      >
                        <span
                          className="size-3 shrink-0 rounded-full"
                          style={{
                            background: areas.find((a) => a.id === s.areaId)
                              ?.color,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">
                            {when} ({duration((s.end ?? now) - s.start)})
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${name}, ${when}`}
                          onClick={() => setEditing(s)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${name}, ${when}`}
                          onClick={() =>
                            window.confirm(`Delete ${name}, ${when}?`) &&
                            removeSession(s.id)
                          }
                        >
                          <Trash2 />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            {list.length > shown && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShown(shown + PAGE)}
              >
                Show more
              </Button>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={close}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
      {/* A sibling, not a child, so it stacks on top and the list keeps its scroll position */}
      {editing && (
        <EditDialog
          key={editing.id}
          session={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function EditDialog({
  session,
  onClose,
}: {
  session: Session;
  onClose: () => void;
}) {
  const { settings } = useData();
  const { clockFormat, weekStartsOn } = settings;
  const running = session.end === null;

  const toField = (t: number): TimeValue => {
    const d = new Date(t);
    const h = d.getHours();
    const hour = clockFormat === "12" ? h % 12 || 12 : h;
    return {
      hour: String(hour).padStart(2, "0"),
      minute: String(d.getMinutes()).padStart(2, "0"),
      pm: h >= 12,
    };
  };

  const [areaId, setAreaId] = useState(session.areaId);
  const [label, setLabel] = useState(session.label ?? "");
  const [startDay, setStartDay] = useState(() => isoDay(session.start));
  const [start, setStart] = useState(() => toField(session.start));
  const [endDay, setEndDay] = useState(() => isoDay(session.end ?? Date.now()));
  const [end, setEnd] = useState(() => toField(session.end ?? Date.now()));
  const [error, setError] = useState("");

  const submit = (e: FormEvent, close: () => void) => {
    e.preventDefault();
    /** The typed time, keeping the original seconds if the field still shows the same minute */
    const read = (day: string, value: TimeValue, original: number) => {
      const time = toTime(value, clockFormat);
      if (!time) return null;
      const t = new Date(`${day}T${time}`).getTime();
      return Math.floor(original / 60_000) === Math.floor(t / 60_000)
        ? original
        : t;
    };
    const from = read(startDay, start, session.start);
    const to = session.end === null ? null : read(endDay, end, session.end);
    if (from === null || (!running && to === null)) {
      const hours = clockFormat === "12" ? "1 to 12" : "0 to 23";
      return setError(
        `Enter the time, with hours from ${hours} and minutes from 0 to 59.`,
      );
    }
    if (areaId === OTHER.id && !label.trim())
      return setError("Enter a task name.");
    const message = updateSession({
      ...session,
      areaId,
      start: from,
      end: to,
      label: areaId === OTHER.id ? label.trim() : undefined,
    });
    if (message) setError(message);
    else close();
  };

  return (
    <Modal onClose={onClose}>
      {(close) => (
        <form
          onSubmit={(e) => submit(e, close)}
          noValidate
          className="space-y-3"
        >
          <h2 className="text-2xl">Update log</h2>
          <div>
            <Label htmlFor="log-area">Time area</Label>
            <select
              id="log-area"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="h-11 w-full cursor-pointer rounded-xl border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {[...settings.areas, OTHER].map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          {areaId === OTHER.id && (
            <div>
              <Label htmlFor="log-name">Task name</Label>
              <Input
                id="log-name"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </div>
          )}
          <DateField
            label="Start date"
            value={startDay}
            onChange={setStartDay}
            weekStartsOn={weekStartsOn}
          />
          <TimeField
            label="Start time"
            value={start}
            onChange={setStart}
            format={clockFormat}
          />
          {running ? (
            <p className="text-sm text-muted-foreground">
              This timer is still running. Stop it on the Tasks page to set an
              end time.
            </p>
          ) : (
            <>
              <DateField
                label="End date"
                value={endDay}
                onChange={setEndDay}
                weekStartsOn={weekStartsOn}
              />
              <TimeField
                label="End time"
                value={end}
                onChange={setEnd}
                format={clockFormat}
              />
            </>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
