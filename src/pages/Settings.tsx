import { useRef } from "react";
import { Download, Moon, Sun, Upload } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { AreaEditor } from "@/components/AreaEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  exportData,
  importData,
  patch,
  removeArea,
  reset,
  useData,
} from "@/lib/store";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function SettingsPage() {
  const { settings } = useData();
  const file = useRef<HTMLInputElement>(null);
  return (
    <div className="max-w-xl space-y-8">
      <PageHeader title="Settings" />
      <div className="space-y-1.5">
        <Label htmlFor="name">Username</Label>
        <Input
          id="name"
          maxLength={40}
          value={settings.name}
          onChange={(e) => patch({ name: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Theme</Label>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant={settings.theme === "light" ? "default" : "outline"}
            onClick={() => patch({ theme: "light" })}
          >
            <Sun /> Light
          </Button>
          <Button
            variant={settings.theme === "dark" ? "default" : "outline"}
            onClick={() => patch({ theme: "dark" })}
          >
            <Moon /> Dark
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>First day of the week</Label>
          <Select
            value={String(settings.weekStartsOn)}
            onValueChange={(v) => patch({ weekStartsOn: Number(v) })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DAYS.map((d, i) => (
                <SelectItem key={d} value={String(i)}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Clock format</Label>
          <Select
            value={settings.clockFormat}
            onValueChange={(v) => patch({ clockFormat: v as "12" | "24" })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24">24-hour</SelectItem>
              <SelectItem value="12">12-hour</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <section>
        <h2 className="mb-1 text-2xl">Time areas</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Removing an area also deletes its logged time.
        </p>
        <AreaEditor
          areas={settings.areas}
          onChange={(areas) => patch({ areas })}
          onRemove={(id) =>
            window.confirm("Remove this area and its logged time?") &&
            removeArea(id)
          }
        />
      </section>
      <section className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportData}>
          <Download /> Export backup
        </Button>
        <Button variant="outline" onClick={() => file.current?.click()}>
          <Upload /> Import backup
        </Button>
        <Button
          variant="destructive"
          onClick={() => window.confirm("Erase all data?") && reset()}
        >
          Erase all data
        </Button>
        <input
          ref={file}
          type="file"
          accept=".json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f || !window.confirm("Replace current data with this backup?"))
              return;
            try {
              importData(await f.text());
            } catch {
              window.alert("That file couldn't be read");
            }
          }}
        />
      </section>
    </div>
  );
}
