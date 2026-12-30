import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  addDays,
  addMonths,
  fmt,
  isoDay,
  startOfDay,
  startOfWeek,
} from "@/lib/time";

/** A month grid. Future days are disabled, and days listed in marked get a dot. */
export function Calendar({
  month,
  onMonthChange,
  selected,
  onPick,
  weekStartsOn,
  marked,
}: {
  month: number;
  onMonthChange: (month: number) => void;
  /** yyyy-mm-dd, as are the entries of marked */
  selected: string | null;
  onPick: (day: string) => void;
  weekStartsOn: number;
  marked?: Set<string>;
}) {
  const today = startOfDay(Date.now());
  const next = addMonths(month, 1);
  const cells: number[] = [];
  for (
    let d = startOfWeek(month, weekStartsOn);
    d < next || cells.length % 7;
    d = startOfDay(addDays(d, 1))
  )
    cells.push(d);

  return (
    <div className="rounded-xl border p-2">
      <div className="mb-1 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous month"
          onClick={() => onMonthChange(addMonths(month, -1))}
        >
          <ChevronLeft />
        </Button>
        <span className="text-sm font-medium">
          {fmt(month, { month: "long", year: "numeric" })}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next month"
          disabled={next > today}
          onClick={() => onMonthChange(next)}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {cells.slice(0, 7).map((d) => (
          <span key={d} className="py-1 text-muted-foreground">
            {fmt(d, { weekday: "narrow" })}
          </span>
        ))}
        {cells.map((d) => {
          if (d < month || d >= next) return <span key={d} />;
          const day = isoDay(d);
          const dot = marked?.has(day);
          return (
            <button
              key={d}
              type="button"
              disabled={d > today}
              aria-pressed={day === selected}
              aria-label={`${fmt(d, { month: "long", day: "numeric", year: "numeric" })}${dot ? ", has entries" : ""}`}
              onClick={() => onPick(day)}
              className={cn(
                "relative h-9 cursor-pointer rounded-lg hover:bg-accent disabled:cursor-not-allowed disabled:opacity-30",
                d === today && "border border-primary",
                day === selected &&
                  "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {new Date(d).getDate()}
              {dot && (
                <span
                  className={cn(
                    "absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full",
                    day === selected ? "bg-primary-foreground" : "bg-primary",
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
