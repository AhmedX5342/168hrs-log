import { useRef } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** What is typed in the field. pm only matters on the 12-hour clock. */
export interface TimeValue {
  hour: string;
  minute: string;
  pm: boolean;
}

export const emptyTime = (pm = false): TimeValue => ({
  hour: "",
  minute: "",
  pm,
});

const pad = (n: number | string) => String(n).padStart(2, "0");
const digits = (s: string) => s.replace(/\D/g, "").slice(-2);

/** "HH:MM" on the 24-hour clock, or null if missing or out of range. Blank minutes mean :00. */
export function toTime(v: TimeValue, format: "12" | "24"): string | null {
  if (!v.hour) return null;
  const h = Number(v.hour);
  const m = Number(v.minute);
  if (m > 59 || (format === "12" ? h < 1 || h > 12 : h > 23)) return null;
  return `${pad(format === "12" ? (h % 12) + (v.pm ? 12 : 0) : h)}:${pad(m)}`;
}

export function TimeField({
  label,
  value,
  onChange,
  format,
}: {
  label: string;
  value: TimeValue;
  onChange: (v: TimeValue) => void;
  format: "12" | "24";
}) {
  const minuteRef = useRef<HTMLInputElement>(null);
  const [minHour, maxHour] = format === "12" ? [1, 12] : [0, 23];

  const stepHour = (by: number) => {
    const size = maxHour - minHour + 1;
    const h = value.hour ? Number(value.hour) + by : by > 0 ? minHour : maxHour;
    onChange({ ...value, hour: pad(((h - minHour + size) % size) + minHour) });
  };
  /** Moves to the next multiple of five */
  const stepMinute = (by: 1 | -1) => {
    const m = Number(value.minute);
    const n = !value.minute
      ? by > 0
        ? 0
        : 55
      : by > 0
        ? Math.floor(m / 5) * 5 + 5
        : Math.ceil(m / 5) * 5 - 5;
    onChange({ ...value, minute: pad((n + 60) % 60) });
  };

  const part = (key: "hour" | "minute", step: (by: 1 | -1) => void) => {
    const name = `${label}: ${key}`;
    const arrow =
      "flex h-8 w-full cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground";
    return (
      <div className="min-w-0 flex-1">
        <button
          type="button"
          tabIndex={-1}
          className={arrow}
          aria-label={`Increase ${name}`}
          onClick={() => step(1)}
        >
          <ChevronUp className="size-4" />
        </button>
        <input
          ref={key === "minute" ? minuteRef : undefined}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={name}
          placeholder={key === "hour" ? "--" : "00"}
          value={value[key]}
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const text = digits(e.target.value);
            onChange({ ...value, [key]: text });
            // Jump to minutes once the hour can't take another digit
            if (
              key === "hour" &&
              (text.length === 2 || Number(text) > (format === "12" ? 1 : 2))
            )
              minuteRef.current?.focus();
          }}
          onBlur={(e) => {
            const text = digits(e.target.value);
            if (text) onChange({ ...value, [key]: pad(text) });
          }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            step(e.key === "ArrowUp" ? 1 : -1);
          }}
          className="h-11 w-full rounded-xl border border-input bg-transparent text-center font-display text-2xl tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <button
          type="button"
          tabIndex={-1}
          className={arrow}
          aria-label={`Decrease ${name}`}
          onClick={() => step(-1)}
        >
          <ChevronDown className="size-4" />
        </button>
      </div>
    );
  };

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="flex items-center gap-1">
        {part("hour", stepHour)}
        <span className="font-display text-2xl">:</span>
        {part("minute", stepMinute)}
      </div>
      {format === "12" && (
        <div className="mt-1 grid grid-cols-2 gap-1">
          {[false, true].map((pm) => (
            <button
              key={String(pm)}
              type="button"
              aria-pressed={value.pm === pm}
              onClick={() => onChange({ ...value, pm })}
              className={cn(
                "h-8 cursor-pointer rounded-lg border text-xs font-medium",
                value.pm === pm
                  ? "border-primary bg-primary text-primary-foreground"
                  : "hover:bg-accent",
              )}
            >
              {pm ? "PM" : "AM"}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}
