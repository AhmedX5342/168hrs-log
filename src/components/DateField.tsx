import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { addDays, addMonths, fmt, startOfDay, startOfWeek } from "@/lib/time";

/** yyyy-mm-dd in local time */
export const isoDay = (t: number) => new Date(t).toLocaleDateString("en-CA");
const parseDay = (day: string) => new Date(`${day}T00:00`).getTime();

/** A date picker that opens inline, so it stays inside the modal. Future days are disabled. */
export function DateField({ label, value, onChange, weekStartsOn }: {
  label: string; value: string; onChange: (day: string) => void; weekStartsOn: number;
}) {
  const selected = parseDay(value);
  const today = startOfDay(Date.now());
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => addMonths(selected, 0));

  const next = addMonths(month, 1);
  const first = startOfWeek(month, weekStartsOn);
  const cells: number[] = [];
  for (let d = first; d < next || cells.length % 7; d = addDays(d, 1)) cells.push(d);

  const relative = selected === today ? "Today, " : selected === addDays(today, -1) ? "Yesterday, " : "";

  return (
    <div>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <button type="button" aria-expanded={open}
        onClick={() => { setMonth(addMonths(selected, 0)); setOpen(!open); }}
        className="flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-input px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
        <span>{relative}{fmt(selected, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
        <CalendarDays className="size-4 text-muted-foreground" />
      </button>
      {open && (
        <div className={cn("mt-2 rounded-xl border p-2", "animate-in fade-in-0 slide-in-from-top-2 duration-200")}>
          <div className="mb-1 flex items-center justify-between">
            <Button type="button" variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
            <span className="text-sm font-medium">{fmt(month, { month: "long", year: "numeric" })}</span>
            <Button type="button" variant="ghost" size="icon" aria-label="Next month" disabled={next > today} onClick={() => setMonth(next)}><ChevronRight /></Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {cells.slice(0, 7).map((d) => <span key={d} className="py-1 text-muted-foreground">{fmt(d, { weekday: "narrow" })}</span>)}
            {cells.map((d) => d < month || d >= next ? <span key={d} /> : (
              <button key={d} type="button" disabled={d > today} aria-pressed={d === selected}
                aria-label={fmt(d, { month: "long", day: "numeric", year: "numeric" })}
                onClick={() => { onChange(isoDay(d)); setOpen(false); }}
                className={cn("h-9 cursor-pointer rounded-lg hover:bg-accent disabled:cursor-not-allowed disabled:opacity-30",
                  d === today && "border border-primary",
                  d === selected && "bg-primary text-primary-foreground hover:bg-primary")}>
                {new Date(d).getDate()}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
