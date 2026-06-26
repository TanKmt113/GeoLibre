import { create } from "zustand";

export interface LayerStateEntry {
  layerId: string;
  visible: boolean;
  frozen: boolean;
  locked: boolean;
  color?: number;
  linetype?: string;
  opacity?: number;
}

export interface LayerStateSnapshot {
  id: string;
  name: string;
  createdAt: number;
  layers: LayerStateEntry[];
}

export interface CadStoreState {
  layerStates: Map<string, LayerStateEntry>;
  snapshots: LayerStateSnapshot[];
  setLayerState: (layerId: string, patch: Partial<LayerStateEntry>) => void;
  saveSnapshot: (name: string) => LayerStateSnapshot;
  restoreSnapshot: (snapshotId: string) => void;
}

const defaultLayerState = (layerId: string): LayerStateEntry => ({
  layerId,
  visible: true,
  frozen: false,
  locked: false,
});

export const useCadStore = create<CadStoreState>()((set, get) => ({
  layerStates: new Map(),
  snapshots: [],

  setLayerState: (layerId, patch) =>
    set((s) => {
      const layerStates = new Map(s.layerStates);
      const current = layerStates.get(layerId) ?? defaultLayerState(layerId);
      layerStates.set(layerId, { ...current, ...patch });
      return { layerStates };
    }),

  saveSnapshot: (name) => {
    const layers = Array.from(get().layerStates.values());
    const snapshot: LayerStateSnapshot = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
      layers,
    };
    set((s) => ({ snapshots: [...s.snapshots, snapshot] }));
    return snapshot;
  },

  restoreSnapshot: (snapshotId) => {
    const snapshot = get().snapshots.find((s) => s.id === snapshotId);
    if (!snapshot) return;
    const layerStates = new Map<string, LayerStateEntry>();
    for (const entry of snapshot.layers) {
      layerStates.set(entry.layerId, { ...entry });
    }
    set({ layerStates });
  },
}));
