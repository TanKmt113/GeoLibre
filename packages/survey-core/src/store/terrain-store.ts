import { create } from "zustand";
import type { JobStatus } from "../types/index.js";

export type TerrainKind = "dem" | "dtm" | "dsm";
export type TerrainDerivative = "none" | "hillshade" | "slope" | "aspect" | "contour";

export interface TerrainModelState {
  id: string;
  layerId: string;
  kind: TerrainKind;
  sourceUri: string;
  status: JobStatus;
  resolution?: number;
  elevationOffset: number;
  derivative: TerrainDerivative;
  contourInterval?: number;
}

export interface TerrainStoreState {
  models: Record<string, TerrainModelState>;
  activeLayerId: string | null;
  upsertModel: (model: TerrainModelState) => void;
  removeModel: (id: string) => void;
  setActiveLayer: (layerId: string | null) => void;
  setDerivative: (layerId: string, derivative: TerrainDerivative, contourInterval?: number) => void;
  setElevationOffset: (layerId: string, offset: number) => void;
}

export const useTerrainStore = create<TerrainStoreState>()((set, get) => ({
  models: {},
  activeLayerId: null,

  upsertModel: (model) =>
    set((s) => ({ models: { ...s.models, [model.id]: model } })),
  removeModel: (id) =>
    set((s) => {
      const { [id]: _, ...rest } = s.models;
      return { models: rest };
    }),
  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  setDerivative: (layerId, derivative, contourInterval) => {
    const model = Object.values(get().models).find((m) => m.layerId === layerId);
    if (!model) return;
    get().upsertModel({ ...model, derivative, contourInterval });
  },
  setElevationOffset: (layerId, elevationOffset) => {
    const model = Object.values(get().models).find((m) => m.layerId === layerId);
    if (!model) return;
    get().upsertModel({ ...model, elevationOffset });
  },
}));
