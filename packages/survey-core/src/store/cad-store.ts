import { create } from "zustand";

export interface LayerStateEntry {
  layerId: string;
  visible: boolean;
  frozen: boolean;
  locked: boolean;
  color?: number;
  linetype?: string;
  lineweight?: number;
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
  ensureLayerState: (layerId: string, seed?: Partial<LayerStateEntry>) => LayerStateEntry;
  setLayerState: (layerId: string, patch: Partial<LayerStateEntry>) => void;
  toggleVisibility: (layerId: string) => void;
  toggleFrozen: (layerId: string) => void;
  toggleLocked: (layerId: string) => void;
  saveSnapshot: (name: string) => LayerStateSnapshot;
  restoreSnapshot: (snapshotId: string) => void;
  deleteSnapshot: (snapshotId: string) => void;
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

  ensureLayerState: (layerId, seed) => {
    const existing = get().layerStates.get(layerId);
    if (existing) return existing;
    const entry: LayerStateEntry = { ...defaultLayerState(layerId), ...seed };
    set((s) => {
      const layerStates = new Map(s.layerStates);
      layerStates.set(layerId, entry);
      return { layerStates };
    });
    return entry;
  },

  setLayerState: (layerId, patch) =>
    set((s) => {
      const layerStates = new Map(s.layerStates);
      const current = layerStates.get(layerId) ?? defaultLayerState(layerId);
      layerStates.set(layerId, { ...current, ...patch });
      return { layerStates };
    }),

  toggleVisibility: (layerId) => {
    const current = get().layerStates.get(layerId) ?? defaultLayerState(layerId);
    get().setLayerState(layerId, { visible: !current.visible });
  },

  toggleFrozen: (layerId) => {
    const current = get().layerStates.get(layerId) ?? defaultLayerState(layerId);
    get().setLayerState(layerId, { frozen: !current.frozen });
  },

  toggleLocked: (layerId) => {
    const current = get().layerStates.get(layerId) ?? defaultLayerState(layerId);
    get().setLayerState(layerId, { locked: !current.locked });
  },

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

  deleteSnapshot: (snapshotId) =>
    set((s) => ({
      snapshots: s.snapshots.filter((snap) => snap.id !== snapshotId),
    })),
}));

/** Effective map visibility: hidden when frozen or user toggled off. */
export function cadLayerEffectiveVisible(state: LayerStateEntry | undefined): boolean {
  if (!state) return true;
  return state.visible && !state.frozen;
}
