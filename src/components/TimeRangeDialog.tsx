import { useState, type FormEvent } from "react";
import { DateField, isoDay } from "@/components/DateField";
import { Modal } from "@/components/Modal";
import { TimeField, emptyTime, toTime } from "@/components/TimeField";
import { Button } from "@/components/ui/button";
import { useData } from "@/lib/store";
import { addDays } from "@/lib/time";

/** With askDate the date is when it started; without, the range ends today. Crossing midnight is handled. */
export function TimeRangeDialog({
  title,
  labels = ["Start", "End"],
  askDate,
  cancel = "Cancel",
  onSave,
  onClose,
}: {
  title: string;
  labels?: [string, string];
  askDate?: boolean;
  cancel?: string;
  onSave: (from: number, to: number) => string | null;
  onClose: () => void;
}) {
  const { clockFormat, weekStartsOn } = useData().settings;
  const [date, setDate] = useState(() => isoDay(Date.now()));
  // On the 12-hour clock, guess AM/PM: bed in the evening and wake in the morning, otherwise the current half of the day
  const nowPm = new Date().getHours() >= 12;
  const [start, setStart] = useState(() => emptyTime(askDate ? nowPm : true));
  const [end, setEnd] = useState(() => emptyTime(askDate ? nowPm : false));
  const [error, setError] = useState("");

  const submit = (e: FormEvent, close: () => void) => {
    e.preventDefault();
    const startTime = toTime(start, clockFormat);
    const endTime = toTime(end, clockFormat);
    if (!startTime || !endTime) {
      const hours = clockFormat === "12" ? "1 to 12" : "0 to 23";
      return setError(
        `Enter both times, with hours from ${hours} and minutes from 0 to 59.`,
      );
    }
    if (startTime === endTime) return setError("Start and end are the same.");
    let from = new Date(`${date}T${startTime}`).getTime();
    let to = new Date(`${date}T${endTime}`).getTime();
    if (to < from) {
      if (askDate) to = addDays(to, 1);
      else from = addDays(from, -1);
    }
    const message = onSave(from, to);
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
          <h2 className="text-2xl">{title}</h2>
          {askDate && (
            <DateField
              label="Date started"
              value={date}
              onChange={setDate}
              weekStartsOn={weekStartsOn}
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <TimeField
              label={labels[0]}
              value={start}
              onChange={setStart}
              format={clockFormat}
            />
            <TimeField
              label={labels[1]}
              value={end}
              onChange={setEnd}
              format={clockFormat}
            />
          </div>
          {error && (
            <p
              role="alert"
              className="animate-in fade-in-0 slide-in-from-top-1 text-sm text-red-500"
            >
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>
              {cancel}
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
