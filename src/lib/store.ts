import { useEffect, useState, useSyncExternalStore } from "react";
import { saveFile } from "./save";

export interface Area {
  id: string;
  name: string;
  icon: string;
  color: string;
}
/** end is null while the timer is running */
export interface Session {
  id: string;
  areaId: string;
  start: number;
  end: number | null;
  label?: string;
}
export type View = "bar" | "pie" | "timeline" | "schedule";
export interface Settings {
  name: string;
  onboarded: boolean;
  theme: "light" | "dark";
  weekStartsOn: number;
  clockFormat: "12" | "24";
  areas: Area[];
  homeChart?: View;
  analyticsView?: View;
  tasksView?: "list" | "grid";
}
export interface Data {
  settings: Settings;
  sessions: Session[];
  /** stretches when the app was on screen; overlaps sessions, so never counted in totals */
  appUse?: { start: number; end: number }[];
  /** day (toDateString) the sleep question was last answered or skipped */
  sleepAsked?: string;
}
export const SLEEP: Area = {
  id: "sleep",
  name: "Sleep",
  icon: "moon",
  color: "#6366f1",
};

/** One-off entries: named per session, never added to the user's areas */
export const OTHER: Area = {
  id: "other",
  name: "Other",
  icon: "sparkles",
  color: "#f59e0b",
};
/** Display only, never stored */
export const UNLOGGED: Area = {
  id: "unlogged",
  name: "Unlogged",
  icon: "moon",
  color: "#64748b55",
};
export const nameOf = (s: Session, areas: Area[]) =>
  s.label ??
  [...areas, OTHER, UNLOGGED].find((a) => a.id === s.areaId)?.name ??
  "Unknown";

const KEY = "168hrs-log:data";
const DEFAULTS: Data = {
  settings: {
    name: "",
    onboarded: false,
    theme: "dark",
    weekStartsOn: 1,
    clockFormat: "24",
    areas: [
      { id: "work", name: "Work", icon: "briefcase", color: "#2f80ed" },
      { id: "study", name: "Study", icon: "graduation-cap", color: "#9b51e0" },
      { id: "health", name: "Health", icon: "dumbbell", color: "#27ae60" },
      { id: "personal", name: "Personal", icon: "heart", color: "#ec4899" },
    ],
  },
  sessions: [],
};

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Data;
  } catch {
    /* unreadable storage: start fresh */
  }
  return DEFAULTS;
}

let data = load();
const listeners = new Set<() => void>();
function set(next: Data) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    window.alert("Couldn't save. Browser storage may be full or blocked.");
  }
  listeners.forEach((l) => l());
}
window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    data = load();
    listeners.forEach((l) => l());
  }
});

export const useData = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => data,
  );

export const patch = (p: Partial<Settings>) =>
  set({ ...data, settings: { ...data.settings, ...p } });

const stopped = () =>
  data.sessions.map((s) => (s.end === null ? { ...s, end: Date.now() } : s));
export const stop = () => set({ ...data, sessions: stopped() });
/** Only one timer runs at a time: starting one stops the other. */
export const start = (areaId: string, label?: string) => {
  const { areas } = data.settings;
  // Sleep joins the areas the first time it's used, so charts can name and colour it
  const addSleep = areaId === SLEEP.id && !areas.some((a) => a.id === areaId);
  set({
    ...data,
    settings: addSleep
      ? { ...data.settings, areas: [...areas, SLEEP] }
      : data.settings,
    sessions: [
      ...stopped(),
      { id: crypto.randomUUID(), areaId, start: Date.now(), end: null, label },
    ],
  });
};
export const removeSession = (id: string) =>
  set({ ...data, sessions: data.sessions.filter((s) => s.id !== id) });
export const removeArea = (id: string) =>
  set({
    ...data,
    settings: {
      ...data.settings,
      areas: data.settings.areas.filter((a) => a.id !== id),
    },
    sessions: data.sessions.filter((s) => s.areaId !== id),
  });

export function importData(text: string) {
  const d = JSON.parse(text) as Data;
  if (!Array.isArray(d?.sessions) || !Array.isArray(d?.settings?.areas))
    throw new Error("Invalid backup");
  set({
    settings: { ...DEFAULTS.settings, ...d.settings },
    sessions: d.sessions,
    appUse: d.appUse,
    sleepAsked: d.sleepAsked,
  });
}
export const exportData = () =>
  saveFile(
    "168hrs-log-backup.json",
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
export const reset = () => set(DEFAULTS);

/** Current time, refreshed every second. */
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** Why [from, to) can't be saved, or null if it can. to is null for the running timer. */
function conflict(
  from: number,
  to: number | null,
  ignore?: string,
): string | null {
  const now = Date.now();
  if (to !== null && to <= from) return "End must be after start.";
  if (from > now || (to ?? 0) > now) return "That time is in the future.";
  const hit = data.sessions.find(
    (s) => s.id !== ignore && s.start < (to ?? now) && (s.end ?? now) > from,
  );
  if (!hit) return null;
  const name = nameOf(hit, data.settings.areas);
  return `Overlaps with ${name} (${new Date(hit.start).toLocaleString()}${hit.end ? "" : ", still running"}).`;
}

/** Adds a finished entry. Returns an error message, or null on success. */
export function addSession(
  areaId: string,
  from: number,
  to: number,
  label?: string,
): string | null {
  const error = conflict(from, to);
  if (error) return error;
  set({
    ...data,
    sessions: [
      ...data.sessions,
      { id: crypto.randomUUID(), areaId, start: from, end: to, label },
    ],
  });
  return null;
}

/** Changes an existing entry. Returns an error message, or null on success. */
export function updateSession(next: Session): string | null {
  const old = data.sessions.find((s) => s.id === next.id);
  if (!old) return "This entry no longer exists.";
  let { start: from, end: to } = next;
  // Times are edited to the minute but stored to the millisecond: an overlap with a
  // neighbour of under a minute is only rounding, so meet the neighbour's edge instead.
  for (const s of data.sessions) {
    if (s.id === next.id) continue;
    const end = s.end ?? Date.now();
    if (
      from !== old.start &&
      s.start < from &&
      end > from &&
      end - from < 60_000
    )
      from = end;
    if (
      to !== null &&
      to !== old.end &&
      s.start > from &&
      to > s.start &&
      to - s.start < 60_000
    )
      to = s.start;
  }
  // Unchanged times aren't re-checked, so an area or name can always be corrected
  if (from !== old.start || to !== old.end) {
    const error = conflict(from, to, next.id);
    if (error) return error;
  }
  if (
    next.areaId === SLEEP.id &&
    !data.settings.areas.some((a) => a.id === SLEEP.id)
  )
    patch({ areas: [...data.settings.areas, SLEEP] });
  set({
    ...data,
    sessions: data.sessions.map((s) =>
      s.id === next.id ? { ...next, start: from, end: to } : s,
    ),
  });
  return null;
}

/** Whether to skip asking about last night: already answered, or a timer already covers it */
export function sleepAnswered({ sessions, sleepAsked }: Data) {
  // A "day" here starts at 4 a.m., so staying up past midnight doesn't ask early
  const day = (t: number) => new Date(t - 4 * 3_600_000).toDateString();
  const today = day(Date.now());
  return (
    sleepAsked === today ||
    sessions.some(
      (s) =>
        s.areaId === SLEEP.id &&
        // Running, or at least 3 hours long (a night rather than a nap) and ended today
        (s.end === null ||
          (s.end - s.start >= 3 * 3_600_000 && day(s.end) === today)),
    )
  );
}

export const skipSleep = () =>
  set({
    ...data,
    sleepAsked: new Date(Date.now() - 4 * 3_600_000).toDateString(),
  });
export function logSleep(from: number, to: number) {
  const error = addSession(SLEEP.id, from, to);
  if (error) return error;
  const { areas } = data.settings;
  if (!areas.some((a) => a.id === SLEEP.id))
    patch({ areas: [...areas, SLEEP] });
  skipSleep();
  return null;
}

/** Records time the app is on screen. A heartbeat, so it survives the app being killed. */
export function trackAppUse() {
  let open = false;
  const beat = () => {
    const now = Date.now();
    const list = [...(data.appUse ?? [])];
    const last = list[list.length - 1];
    const visible = document.visibilityState === "visible";
    if (open && last && now - last.end < 15000)
      list[list.length - 1] = { start: last.start, end: now };
    else if (visible) list.push({ start: now, end: now });
    else return;
    open = visible;
    set({ ...data, appUse: list });
  };
  document.addEventListener("visibilitychange", beat);
  setInterval(beat, 5000);
  beat();
}
