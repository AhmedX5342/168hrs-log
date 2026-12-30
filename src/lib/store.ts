import { useEffect, useState, useSyncExternalStore } from "react";

export interface Area { id: string; name: string; icon: string; color: string }
/** end is null while the timer is running */
export interface Session { id: string; areaId: string; start: number; end: number | null }
export interface Settings {
  name: string; onboarded: boolean; theme: "light" | "dark";
  weekStartsOn: number; clockFormat: "12" | "24"; areas: Area[];
}
export interface Data { settings: Settings; sessions: Session[] }

const KEY = "168hrs-log:data";
const DEFAULTS: Data = {
  settings: {
    name: "", onboarded: false, theme: "dark", weekStartsOn: 1, clockFormat: "24",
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
  } catch { /* unreadable storage: start fresh */ }
  return DEFAULTS;
}

let data = load();
const listeners = new Set<() => void>();
function set(next: Data) {
  data = next;
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch { window.alert("Couldn't save. Browser storage may be full or blocked."); }
  listeners.forEach((l) => l());
}
window.addEventListener("storage", (e) => {
  if (e.key === KEY) { data = load(); listeners.forEach((l) => l()); }
});

export const useData = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => data);

export const patch = (p: Partial<Settings>) => set({ ...data, settings: { ...data.settings, ...p } });

const stopped = () => data.sessions.map((s) => (s.end === null ? { ...s, end: Date.now() } : s));
export const stop = () => set({ ...data, sessions: stopped() });
/** Only one timer runs at a time: starting one stops the other. */
export const start = (areaId: string) =>
  set({ ...data, sessions: [...stopped(), { id: crypto.randomUUID(), areaId, start: Date.now(), end: null }] });
export const removeSession = (id: string) =>
  set({ ...data, sessions: data.sessions.filter((s) => s.id !== id) });
export const removeArea = (id: string) =>
  set({
    settings: { ...data.settings, areas: data.settings.areas.filter((a) => a.id !== id) },
    sessions: data.sessions.filter((s) => s.areaId !== id),
  });

export function importData(text: string) {
  const d = JSON.parse(text) as Data;
  if (!Array.isArray(d?.sessions) || !Array.isArray(d?.settings?.areas)) throw new Error("Invalid backup");
  set({ settings: { ...DEFAULTS.settings, ...d.settings }, sessions: d.sessions });
}
export function exportData() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "168hrs-log-backup.json";
  a.click();
  URL.revokeObjectURL(a.href);
}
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
