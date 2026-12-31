import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { LIFE_AREA_ICONS, LifeAreaIcon } from "@/features/life-areas/icons";
import { nextAreaColor, tint } from "@/features/life-areas/colors";
import { AreaColorButton } from "@/features/life-areas/AreaColorButton";
import type { Area } from "@/lib/store";

export function AreaEditor({
  areas,
  onChange,
  onRemove,
}: {
  areas: Area[];
  onChange: (a: Area[]) => void;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("sparkles");
  const update = (id: string, p: Partial<Area>) =>
    onChange(areas.map((a) => (a.id === id ? { ...a, ...p } : a)));
  /** Swaps an area with its neighbour */
  const move = (from: number, by: 1 | -1) => {
    const next = [...areas];
    [next[from], next[from + by]] = [next[from + by], next[from]];
    onChange(next);
  };
  const add = () => {
    if (!name.trim()) return;
    onChange([
      ...areas,
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        icon,
        color: nextAreaColor(areas),
      },
    ]);
    setName("");
  };
  return (
    <div className="space-y-2">
      {areas.map((a, i) => (
        <div
          key={a.id}
          className="flex items-center gap-2 rounded-2xl border bg-card p-3"
        >
          <div className="flex shrink-0 flex-col">
            {([-1, 1] as const).map((by) => (
              <button
                key={by}
                type="button"
                aria-label={`Move ${a.name} ${by < 0 ? "up" : "down"}`}
                disabled={!areas[i + by]}
                onClick={() => move(i, by)}
                className="flex h-6 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
              >
                {by < 0 ? (
                  <ChevronUp className="size-4" />
                ) : (
                  <ChevronDown className="size-4" />
                )}
              </button>
            ))}
          </div>
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl"
            style={{ background: tint(a.color), color: a.color }}
          >
            <LifeAreaIcon icon={a.icon} className="size-4" />
          </div>
          <Input
            aria-label="Area name"
            className="min-w-0"
            value={a.name}
            onChange={(e) => update(a.id, { name: e.target.value })}
          />
          <AreaColorButton
            color={a.color}
            onChange={(color) => update(a.id, { color })}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${a.name}`}
            onClick={() => onRemove(a.id)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div className="space-y-3 rounded-2xl border border-dashed p-4">
        <div className="flex gap-2">
          <Input
            placeholder="New time area"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <Button onClick={add}>
            <Plus /> Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.keys(LIFE_AREA_ICONS).map((k) => (
            <button
              key={k}
              type="button"
              aria-label={k}
              aria-pressed={icon === k}
              onClick={() => setIcon(k)}
              className={cn(
                "flex size-9 items-center justify-center rounded-xl border transition-colors",
                icon === k
                  ? "border-primary bg-primary text-primary-foreground"
                  : "hover:bg-accent",
              )}
            >
              <LifeAreaIcon icon={k} className="size-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
