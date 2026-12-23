"use client";
import { useState } from "react";
import { SWATCHES } from "@/lib/constants";

export function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border-b border-line/70 px-4 py-4 last:border-0">
      <div className="mb-2.5 flex items-center justify-between">
        <h4 className="panel-title mb-0">{title}</h4>
        {aside}
      </div>
      {children}
    </section>
  );
}

/**
 * A range with its number, which can also be typed (Enter or leaving the field finishes, arrow
 * keys step). The number shown is value × scale, rounded to `decimals`, followed by `unit`.
 */
export function Slider({
  label, value, min, max, step = 0.01, onChange, scale = 1, decimals = 0, unit = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  scale?: number;
  decimals?: number;
  unit?: string;
}) {
  // what is being typed right now; null = show the value itself
  const [draft, setDraft] = useState<string | null>(null);
  const show = (v: number) => String(Number((v * scale).toFixed(decimals)));
  const parse = (t: string) => (/\d/.test(t) ? Number(t.replace(",", ".")) / scale : NaN);
  const inRange = (v: number) => v >= min - 1e-9 && v <= max + 1e-9;
  const clampTo = (v: number) => Math.min(max, Math.max(min, v));
  const finish = () => {
    const v = draft === null ? NaN : parse(draft);
    if (Number.isFinite(v) && !inRange(v)) onChange(clampTo(v));
    setDraft(null);
  };
  return (
    <div className="mb-2.5 last:mb-0">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-ink-2">
        <span>{label}</span>
        <span dir="ltr" className="flex items-center gap-0.5 tabular-nums text-ink-3">
          <input
            type="text"
            inputMode="decimal"
            aria-label={`${label} – הקלדת מספר`}
            title={`${show(min)} עד ${show(max)}`}
            className="w-14 rounded-md border border-line bg-card px-1.5 py-0.5 text-center text-ink outline-none hover:border-ink-3 focus:border-ink"
            value={draft ?? show(value)}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              setDraft(e.target.value);
              const v = parse(e.target.value);
              if (Number.isFinite(v) && inRange(v)) onChange(clampTo(v));
            }}
            onBlur={finish}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
              const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              setDraft(null);
              onChange(clampTo(value + d * Math.max(step, 10 ** -decimals / scale)));
            }}
          />
          <span className="min-w-3">{unit}</span>
        </span>
      </div>
      <input type="range" aria-label={label} className="w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function Swatches({ value, onChange, allowNone = false }: { value: string; onChange: (c: string) => void; allowNone?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {allowNone && (
        <button
          title="ללא"
          onClick={() => onChange("transparent")}
          className={`relative h-6 w-6 overflow-hidden rounded-full border bg-white ${value === "transparent" ? "ring-2 ring-accent ring-offset-1" : "border-line"}`}
        >
          <span className="absolute left-1/2 top-[-2px] h-7 w-px -translate-x-1/2 rotate-45 bg-accent" />
        </button>
      )}
      {SWATCHES.map((c) => (
        <button
          key={c}
          title={c}
          onClick={() => onChange(c)}
          className={`h-6 w-6 rounded-full border border-black/10 transition hover:scale-110 ${value.toLowerCase() === c ? "ring-2 ring-accent ring-offset-1" : ""}`}
          style={{ background: c }}
        />
      ))}
      <label className="relative h-6 w-6 cursor-pointer overflow-hidden rounded-full border border-line" title="צבע מותאם" style={{ background: "conic-gradient(red,yellow,lime,cyan,blue,magenta,red)" }}>
        <input type="color" className="absolute inset-0 opacity-0" value={value.startsWith("#") && value.length === 7 ? value : "#000000"} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center justify-between py-1 text-sm text-ink-2">
      <span>{label}</span>
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-accent" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "right-[18px]"}`} />
      </span>
    </button>
  );
}
