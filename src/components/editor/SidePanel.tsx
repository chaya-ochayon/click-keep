"use client";
import { useCallback, useState } from "react";
import { clamp } from "@/lib/geometry";
import { Icon } from "../ui/Icon";

export interface PanelState {
  open: boolean;
  width: number;
  setOpen: (open: boolean) => void;
  setWidth: (w: number) => void;
  min: number;
  max: number;
  normal: number;
}

/** Open / closed and width of a side panel, remembered for the next visit. */
export function usePanel(name: string, normal: number, min: number, max: number): PanelState {
  const key = `album-panel:${name}`;
  const [s, setS] = useState<{ open: boolean; width: number }>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? "null");
      if (typeof v?.open === "boolean" && typeof v?.width === "number") return { open: v.open, width: clamp(v.width, min, max) };
    } catch {
      // no saved state
    }
    return { open: true, width: normal };
  });
  const change = useCallback(
    (p: Partial<{ open: boolean; width: number }>) =>
      setS((old) => {
        const next = { ...old, ...p };
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // storage is blocked – the panel still works
        }
        return next;
      }),
    [key],
  );
  const setOpen = useCallback((open: boolean) => change({ open }), [change]);
  const setWidth = useCallback((w: number) => change({ width: Math.round(clamp(w, min, max)) }), [change, min, max]);
  return { ...s, setOpen, setWidth, min, max, normal };
}

/**
 * A panel at the side of the screen. Dragging its inner edge changes the width,
 * the small button on that edge closes and opens it.
 */
export function SidePanel({ side, panel, label, children }: { side: "right" | "left"; panel: PanelState; label: string; children: React.ReactNode }) {
  const { open, width, setOpen, setWidth, min, max, normal } = panel;
  const sign = side === "right" ? -1 : 1;

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const x0 = e.clientX;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev: Event) => setWidth(width + sign * ((ev as PointerEvent).clientX - x0));
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  return (
    <aside className={`relative z-20 flex shrink-0 bg-card ${side === "right" ? "border-l" : "border-r"} border-line`} style={open ? { width } : undefined} aria-label={label}>
      {children}
      {open && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={`רוחב ${label}`}
          aria-valuenow={width}
          aria-valuemin={min}
          aria-valuemax={max}
          tabIndex={0}
          title="גררו לשינוי הרוחב. לחיצה כפולה מחזירה לרוחב הרגיל"
          className={`absolute inset-y-0 w-2 cursor-col-resize touch-none transition-colors hover:bg-accent/30 focus-visible:bg-accent/30 focus-visible:outline-none ${side === "right" ? "right-full" : "left-full"}`}
          onPointerDown={startResize}
          onDoubleClick={() => setWidth(normal)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowLeft" ? -20 : e.key === "ArrowRight" ? 20 : 0;
            if (!d) return;
            e.preventDefault();
            setWidth(width + sign * d);
          }}
        />
      )}
      <button
        type="button"
        className={`absolute top-1/2 flex h-14 w-5 -translate-y-1/2 items-center justify-center border border-line bg-card text-ink-2 shadow-sm hover:bg-ink hover:text-paper ${
          side === "right" ? "right-full rounded-l-lg border-r-0" : "left-full rounded-r-lg border-l-0"
        }`}
        title={open ? `סגירת ${label}` : `פתיחת ${label}`}
        aria-label={open ? `סגירת ${label}` : `פתיחת ${label}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name={(side === "right") === open ? "chevronRight" : "chevronLeft"} size={16} />
      </button>
    </aside>
  );
}

/** Column of icon buttons; each one opens its own group of options. */
export function Rail<T extends string>({ items, active, onPick, side }: { items: { id: T; label: string; icon: string }[]; active: T | null; onPick: (id: T) => void; side: "right" | "left" }) {
  return (
    <nav className={`flex w-16 shrink-0 flex-col items-center gap-1 overflow-y-auto border-line py-3 ${side === "right" ? "border-l" : "border-r"}`}>
      {items.map((t) => (
        <button
          key={t.id}
          onClick={() => onPick(t.id)}
          aria-pressed={active === t.id}
          className={`flex w-14 shrink-0 flex-col items-center gap-1 rounded-lg py-2 text-[11px] leading-tight transition ${active === t.id ? "bg-ink text-paper" : "text-ink-2 hover:bg-paper-2"}`}
        >
          <Icon name={t.icon} size={19} />
          {t.label}
        </button>
      ))}
    </nav>
  );
}
