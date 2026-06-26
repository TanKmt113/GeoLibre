import { create } from "zustand";

export type SelectionMode = "single" | "multi" | "box";

export interface SelectionState {
  activeLayerId: string | null;
  selectedFeatureIds: string[];
  mode: SelectionMode;
  hoverFeatureId: string | null;
  flashFeatureId: string | null;
  setActiveLayer: (layerId: string | null) => void;
  selectFeatures: (ids: string[], append?: boolean) => void;
  clearSelection: () => void;
  setMode: (mode: SelectionMode) => void;
  setHoverFeature: (id: string | null) => void;
  flashFeature: (id: string | null) => void;
}

export const useSelectionStore = create<SelectionState>()((set, get) => ({
  activeLayerId: null,
  selectedFeatureIds: [],
  mode: "single",
  hoverFeatureId: null,
  flashFeatureId: null,

  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  selectFeatures: (ids, append = false) => {
    if (append && get().mode === "multi") {
      const merged = new Set([...get().selectedFeatureIds, ...ids]);
      set({ selectedFeatureIds: [...merged] });
    } else {
      set({ selectedFeatureIds: ids });
    }
  },
  clearSelection: () =>
    set({ selectedFeatureIds: [], hoverFeatureId: null, flashFeatureId: null }),
  setMode: (mode) => set({ mode }),
  setHoverFeature: (hoverFeatureId) => set({ hoverFeatureId }),
  flashFeature: (flashFeatureId) => {
    set({ flashFeatureId });
    if (flashFeatureId) {
      window.setTimeout(() => {
        if (get().flashFeatureId === flashFeatureId) {
          set({ flashFeatureId: null });
        }
      }, 1200);
    }
  },
}));
