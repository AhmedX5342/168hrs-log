import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addDays } from "@/lib/time";

const isoDay = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/** With askDate the date is when it started; without, the range ends today. Crossing midnight is handled. */
export function TimeRangeDialog({ title, labels = ["Start", "End"], askDate, cancel = "Cancel", onSave, onClose }: {
  title: string; labels?: [string, string]; askDate?: boolean; cancel?: string;
  onSave: (from: number, to: number) => string | null; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(() => isoDay(Date.now()));
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    let from = new Date(`${date}T${start}`).getTime();
    let to = new Date(`${date}T${end}`).getTime();
    if (start === end) return setError("Start and end are the same.");
    if (to < from) { if (askDate) to = addDays(to, 1); else from = addDays(from, -1); }
    const message = onSave(from, to);
    if (message) setError(message); else onClose();
  };

  return (
    <dialog ref={ref} onCancel={onClose} className="m-auto w-[min(92vw,22rem)] rounded-2xl border bg-card p-5 text-foreground backdrop:bg-black/60">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-2xl">{title}</h2>
        {askDate && <div><Label>Date started</Label><Input type="date" required max={isoDay(Date.now())} value={date} onChange={(e) => setDate(e.target.value)} /></div>}
        <div className="grid grid-cols-2 gap-3">
          <div><Label>{labels[0]}</Label><Input type="time" required value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div><Label>{labels[1]}</Label><Input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} /></div>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>{cancel}</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </dialog>
  );
}
