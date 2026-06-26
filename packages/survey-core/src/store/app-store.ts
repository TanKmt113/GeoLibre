import { create } from "zustand";
import { persist } from "zustand/middleware";
import { initLogger } from "../logging/logger.js";
import {
  DEFAULT_APP_SETTINGS,
  type AppSettings,
} from "../types/settings.js";

export interface AppState {
  settings: AppSettings;
  selectedLayerId: string | null;
  pointerCoords: [number, number] | null;
  setSettings: (patch: Partial<AppSettings>) => void;
  setTheme: (theme: AppSettings["theme"]) => void;
  setLanguage: (language: AppSettings["language"]) => void;
  setSelectedLayerId: (id: string | null) => void;
  setPointerCoords: (coords: [number, number] | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      settings: DEFAULT_APP_SETTINGS,
      selectedLayerId: null,
      pointerCoords: null,
      setSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),
      setTheme: (theme) =>
        set((s) => ({ settings: { ...s.settings, theme } })),
      setLanguage: (language) =>
        set((s) => ({ settings: { ...s.settings, language } })),
      setSelectedLayerId: (selectedLayerId) => set({ selectedLayerId }),
      setPointerCoords: (pointerCoords) => set({ pointerCoords }),
    }),
    {
      name: "geolibre-survey:v1:app-store",
      partialize: (s) => ({ settings: s.settings }),
    },
  ),
);

initLogger(() => useAppStore.getState().settings.logging);
