import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/components/Calendar";
import { addDays, addMonths, fmt, isoDay, startOfDay } from "@/lib/time";

export { isoDay };
const parseDay = (day: string) => new Date(`${day}T00:00`).getTime();

/** A date picker that opens inline, so it stays inside the modal. Future days are disabled. */
export function DateField({
  label,
  value,
  onChange,
  weekStartsOn,
}: {
  label: string;
  value: string;
  onChange: (day: string) => void;
  weekStartsOn: number;
}) {
  const selected = parseDay(value);
  const today = startOfDay(Date.now());
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => addMonths(selected, 0));

  const relative =
    selected === today
      ? "Today, "
      : selected === addDays(today, -1)
        ? "Yesterday, "
        : "";

  return (
    <div>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setMonth(addMonths(selected, 0));
          setOpen(!open);
        }}
        className="flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-input px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        <span>
          {relative}
          {fmt(selected, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        <CalendarDays className="size-4 text-muted-foreground" />
      </button>
      {open && (
        <div className="mt-2 animate-in fade-in-0 slide-in-from-top-2 duration-200">
          <Calendar
            month={month}
            onMonthChange={setMonth}
            selected={value}
            weekStartsOn={weekStartsOn}
            onPick={(day) => {
              onChange(day);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
