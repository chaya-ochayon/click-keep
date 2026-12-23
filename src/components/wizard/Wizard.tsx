"use client";
import { useEffect } from "react";
import { loadDraft, loadImages } from "@/lib/storage";
import type { PageSettings } from "@/lib/types";
import { DEFAULT_PAGE, useWizard, type Step } from "@/store/wizard";
import { Header } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { SettingsStep } from "./SettingsStep";
import { SuggestionsStep } from "./SuggestionsStep";
import { UploadStep } from "./UploadStep";

const STEPS: { id: Step; label: string }[] = [
  { id: "upload", label: "העלאת תמונות" },
  { id: "settings", label: "הגדרות העמוד" },
  { id: "suggestions", label: "הצעות עיצוב" },
];

export default function Wizard() {
  const { step, hydrated, hydrate, setStep, images, suggestions, reset } = useWizard();

  useEffect(() => {
    if (hydrated) return;
    (async () => {
      const d = await loadDraft<{ imageIds: string[]; page: PageSettings; step: Step }>();
      if (!d) return hydrate({});
      const imgs = await loadImages(d.imageIds ?? []);
      hydrate({ images: imgs, page: { ...DEFAULT_PAGE, ...d.page }, step: imgs.length ? d.step ?? "upload" : "upload" });
    })();
  }, [hydrated, hydrate]);

  const idx = STEPS.findIndex((s) => s.id === step);
  const canGo = (s: Step) => s === "upload" || (s === "settings" && images.length > 0) || (s === "suggestions" && suggestions.length > 0);

  return (
    <>
      <Header>
        {images.length > 0 && (
          <button className="btn-ghost px-4 py-2 text-sm" onClick={reset}>
            <Icon name="refresh" size={15} /> התחלה מחדש
          </button>
        )}
      </Header>
      <main className="flex-1 px-5 pb-6 pt-8">
        <ol className="mx-auto mb-10 flex max-w-3xl items-center justify-center gap-2 text-sm">
          {STEPS.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <button
                disabled={!canGo(s.id)}
                onClick={() => setStep(s.id)}
                className={`flex items-center gap-2 rounded-full py-1.5 pe-4 ps-1.5 transition disabled:cursor-default ${
                  i === idx ? "bg-ink text-paper" : i < idx ? "text-ink hover:bg-paper-2" : "text-ink-3"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    i === idx ? "bg-paper text-ink" : i < idx ? "bg-sage text-white" : "border border-line"
                  }`}
                >
                  {i < idx ? <Icon name="check" size={13} stroke={2.4} /> : i + 1}
                </span>
                {s.label}
              </button>
              {i < STEPS.length - 1 && <span className="h-px w-6 bg-line sm:w-12" />}
            </li>
          ))}
          <li className="flex items-center gap-2 text-ink-3">
            <span className="h-px w-6 bg-line sm:w-12" />
            <span className="flex items-center gap-2 py-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border border-line text-xs">4</span>
              עריכה והורדה
            </span>
          </li>
        </ol>

        {!hydrated ? (
          <p className="text-center text-ink-3">טוען…</p>
        ) : step === "upload" ? (
          <UploadStep />
        ) : step === "settings" ? (
          <SettingsStep />
        ) : (
          <SuggestionsStep />
        )}
      </main>
    </>
  );
}
