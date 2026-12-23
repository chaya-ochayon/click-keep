"use client";
import { create } from "zustand";
import type { PageSettings, RuntimeImage } from "@/lib/types";
import { nextSuggestions, type Suggestion } from "@/lib/engine";
import { saveDraft } from "@/lib/storage";
import { ensureColors } from "@/lib/colors";

export type Step = "upload" | "settings" | "suggestions";

interface WizardState {
  step: Step;
  images: RuntimeImage[];
  page: PageSettings;
  suggestions: Suggestion[];
  shown: string[];
  round: number;
  hydrated: boolean;
  setStep: (s: Step) => void;
  addImages: (imgs: RuntimeImage[]) => void;
  removeImage: (id: string) => void;
  setPage: (p: Partial<PageSettings>) => void;
  generate: (fresh?: boolean) => Promise<void>;
  hydrate: (d: Partial<Pick<WizardState, "images" | "page" | "step">>) => void;
  reset: () => void;
}

export const DEFAULT_PAGE: PageSettings = {
  widthCm: 30,
  heightCm: 30,
  presetId: "30x30",
  desiredCount: null,
  countMin: null,
  countMax: null,
  style: null,
  pageCount: 1,
  spread: true,
};

function persist(s: WizardState) {
  void saveDraft({ imageIds: s.images.map((i) => i.id), page: s.page, step: s.step === "suggestions" ? "settings" : s.step });
}

export const useWizard = create<WizardState>((set, get) => ({
  step: "upload",
  images: [],
  page: DEFAULT_PAGE,
  suggestions: [],
  shown: [],
  round: 0,
  hydrated: false,
  setStep: (step) => {
    set({ step });
    persist(get());
  },
  addImages: (imgs) => {
    set((s) => ({ images: [...s.images, ...imgs.filter((i) => !s.images.some((x) => x.id === i.id))] }));
    persist(get());
  },
  removeImage: (id) => {
    set((s) => ({ images: s.images.filter((i) => i.id !== id) }));
    persist(get());
  },
  setPage: (p) => {
    // changing page settings invalidates the "already shown" memory
    set((s) => ({ page: { ...s.page, ...p }, shown: [], round: 0 }));
    persist(get());
  },
  generate: async (fresh = false) => {
    await ensureColors(get().images); // backgrounds are tinted from the photos' colours
    const s = get();
    const round = fresh ? 0 : s.round + 1;
    const { suggestions, shown } = nextSuggestions(s.images, s.page, new Set(fresh ? [] : s.shown), round);
    set({ suggestions, shown: [...shown], round, step: "suggestions" });
  },
  hydrate: (d) => set({ ...d, ...(d.page && { page: { ...d.page, spread: true } }), hydrated: true }),
  reset: () => {
    set({ step: "upload", images: [], page: DEFAULT_PAGE, suggestions: [], shown: [], round: 0, hydrated: true });
    persist(get());
  },
}));
