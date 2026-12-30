import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useData } from "@/lib/store";
import { addDays } from "@/lib/time";

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const data = useData();
  const ref = useRef<HTMLDialogElement>(null);
  const today = new Date().toLocaleDateString("en-CA");
  const [mode, setMode] = useState<"year" | "month" | "range">("month");
  const [year, setYear] = useState(today.slice(0, 4));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [status, setStatus] = useState("");
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const [y, m] = month.split("-").map(Number);
    const [from, to] =
      mode === "year" ? [new Date(+year, 0, 1).getTime(), new Date(+year + 1, 0, 1).getTime()]
      : mode === "month" ? [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()]
      : [new Date(`${start}T00:00`).getTime(), addDays(new Date(`${end}T00:00`).getTime(), 1)];
    if (!(to > from)) return setStatus("The to date is before the from date.");
    setStatus("Preparing…");
    try {
      // loaded on demand: the Excel library is large
      await (await import("@/lib/excel")).exportExcel(data, from, to);
      onClose();
    } catch { setStatus("Export failed."); }
  };

  return (
    <dialog ref={ref} onCancel={onClose} className="m-auto w-[min(92vw,22rem)] rounded-2xl border bg-card p-5 text-foreground backdrop:bg-black/60">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-2xl">Export to Excel</h2>
        <div className="grid grid-cols-3 gap-2">
          {(["year", "month", "range"] as const).map((x) => (
            <Button key={x} type="button" className="capitalize" variant={x === mode ? "default" : "outline"} onClick={() => setMode(x)}>{x === "range" ? "Period" : x}</Button>
          ))}
        </div>
        {mode === "year" && <div><Label>Year</Label><Input type="number" min={2000} max={2100} required value={year} onChange={(e) => setYear(e.target.value)} /></div>}
        {mode === "month" && <div><Label>Month</Label><Input type="month" required value={month} onChange={(e) => setMonth(e.target.value)} /></div>}
        {mode === "range" && (
          <div className="grid grid-cols-2 gap-3">
            <div><Label>From date</Label><Input type="date" required value={start} onChange={(e) => setStart(e.target.value)} /></div>
            <div><Label>To date</Label><Input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} /></div>
          </div>
        )}
        <p className="text-sm text-muted-foreground">{status}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={status === "Preparing…"}>Export</Button>
        </div>
      </form>
    </dialog>
  );
}
