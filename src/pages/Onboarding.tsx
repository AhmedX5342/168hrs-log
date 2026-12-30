import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Moon, Sun, Upload } from "lucide-react";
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
import { AreaEditor } from "@/components/AreaEditor";
import { cn } from "@/lib/utils";
import { importData, patch, useData } from "@/lib/store";

const WEEKDAY_OPTIONS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
].map((label, value) => ({ label, value }));

const FACTS = [
  { value: "168", label: "hours in every week" },
  { value: "~17h", label: "lost weekly to scrolling, on average" },
  { value: "56h", label: "go to sleep — if you're lucky" },
];

const TOTAL_STEPS = 3;

function ProgressBar({ current }: { current: number }) {
  return (
    <div
      className="mb-10 flex gap-2"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={TOTAL_STEPS}
      aria-valuenow={current}
      aria-label={`Step ${current} of ${TOTAL_STEPS}`}
    >
      {Array.from({ length: TOTAL_STEPS }, (_, i) => (
        <div
          key={i}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full bg-primary transition-all duration-500",
              i < current ? "w-full" : "w-0",
            )}
          />
        </div>
      ))}
    </div>
  );
}

export default function Onboarding() {
  /** 0 = intro, 1 = name, 2 = time areas, 3 = preferences */
  const [step, setStep] = useState(0);
  const { settings } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const goNextFromName = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Tell us what to call you");
    setStep(2);
  };
  const doImport = async (file: File) => {
    try {
      importData(await file.text());
    } catch {
      window.alert("That file couldn't be read");
    }
  };
  const finish = () => patch({ name: name.trim(), onboarded: true });

  // ── Intro ────────────────────────────────────────────────────────────────
  if (step === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 py-12">
        <div key="intro" className="max-w-xl animate-fade-up text-center">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
            Welcome to
          </p>
          <h1 className="text-6xl text-gradient-primary sm:text-8xl">
            168hrs log
          </h1>
          <p className="mx-auto mt-6 max-w-md text-lg text-muted-foreground">
            Every week holds exactly 168 hours. Start a timer for what you are
            doing and see where yours really go.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {FACTS.map((f, i) => (
              <div
                key={f.label}
                className="rounded-2xl border bg-card p-4 animate-fade-up"
                style={{ animationDelay: `${150 + i * 100}ms` }}
              >
                <div className="font-display text-3xl">{f.value}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {f.label}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button
              size="lg"
              className="rounded-full px-8"
              onClick={() => setStep(1)}
            >
              Track them <ArrowRight />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-full px-6"
              onClick={() => fileRef.current?.click()}
            >
              <Upload /> Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void doImport(f);
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Steps 1–3 ────────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <ProgressBar current={step} />

        {/* Step 1 — name */}
        {step === 1 && (
          <form
            key="name"
            onSubmit={goNextFromName}
            className="animate-fade-up"
          >
            <h2 className="text-5xl">What should we call you?</h2>
            <p className="mt-3 text-muted-foreground">
              Just a first name is fine.
            </p>
            <div className="mt-8 space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                autoFocus
                placeholder="your name"
                className="h-12 text-base"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <Button
              type="submit"
              size="lg"
              className="mt-6 w-full rounded-full"
            >
              Next <ArrowRight />
            </Button>
          </form>
        )}

        {/* Step 2 — time areas */}
        {step === 2 && (
          <div key="areas" className="animate-fade-up">
            <h2 className="text-5xl">Your time areas</h2>
            <p className="mb-8 mt-3 text-muted-foreground">
              These are what you will time. Keep them, remove any, or add your
              own.
            </p>
            <AreaEditor
              areas={settings.areas}
              onChange={(areas) => patch({ areas })}
              onRemove={(id) =>
                patch({ areas: settings.areas.filter((a) => a.id !== id) })
              }
            />
            <div className="mt-8 flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="rounded-full"
                onClick={() => setStep(1)}
              >
                <ArrowLeft /> Previous
              </Button>
              <Button
                type="button"
                size="lg"
                className="flex-1 rounded-full"
                onClick={() => setStep(3)}
              >
                Next <ArrowRight />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3 — preferences */}
        {step === 3 && (
          <div key="prefs" className="animate-fade-up">
            <h2 className="text-5xl">Make it yours</h2>
            <p className="mt-3 text-muted-foreground">
              You can change any of this later in Settings.
            </p>

            <div className="mt-8 space-y-5">
              <div className="space-y-1.5">
                <Label>Theme</Label>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { value: "light", label: "Light", Icon: Sun },
                      { value: "dark", label: "Dark", Icon: Moon },
                    ] as const
                  ).map(({ value, label, Icon }) => {
                    const active = settings.theme === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => patch({ theme: value })}
                        className={cn(
                          "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "hover:bg-accent",
                        )}
                      >
                        <Icon className="size-4" /> {label}
                      </button>
                    );
                  })}
                </div>
              </div>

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
                    {WEEKDAY_OPTIONS.map((d) => (
                      <SelectItem key={d.value} value={String(d.value)}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Clock format</Label>
                <Select
                  value={settings.clockFormat}
                  onValueChange={(v) =>
                    patch({ clockFormat: v === "12" ? "12" : "24" })
                  }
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

            <div className="mt-8 flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="rounded-full"
                onClick={() => setStep(2)}
              >
                <ArrowLeft /> Previous
              </Button>
              <Button
                type="button"
                size="lg"
                className="flex-1 rounded-full"
                onClick={finish}
              >
                Start logging <ArrowRight />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
