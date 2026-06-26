import { create } from "zustand";
import {
  DEFAULT_DOCK_LAYOUT,
  DEFAULT_MAP_VIEW,
  type DockLayout,
  type LayerNode,
  type MapViewState,
} from "../types/index.js";
import {
  DEFAULT_PROJECT_SETTINGS,
  type ProjectSettings,
} from "../types/settings.js";
import { createDefaultLayer, removeLayerFromTree } from "../layer/layer-tree.js";
import type { LayerType } from "../types/index.js";

export interface ProjectState {
  id: string | null;
  name: string;
  description: string;
  isDirty: boolean;
  layers: LayerNode[];
  mapView: MapViewState;
  settings: ProjectSettings;
  dockLayout: DockLayout;
  setProjectMeta: (name: string, description?: string) => void;
  setMapView: (mapView: MapViewState) => void;
  setDockLayout: (dockLayout: DockLayout) => void;
  setSettings: (settings: Partial<ProjectSettings>) => void;
  addLayer: (type: LayerType, name?: string) => string;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, patch: Partial<LayerNode>) => void;
  setLayers: (layers: LayerNode[]) => void;
  markSaved: () => void;
  resetProject: (payload: {
    id: string;
    name: string;
    description?: string;
    layers?: LayerNode[];
    mapView?: MapViewState;
    settings?: ProjectSettings;
    dockLayout?: DockLayout;
  }) => void;
  clearProject: () => void;
}

const emptyState = {
  id: null as string | null,
  name: "",
  description: "",
  isDirty: false,
  layers: [] as LayerNode[],
  mapView: DEFAULT_MAP_VIEW,
  settings: DEFAULT_PROJECT_SETTINGS,
  dockLayout: DEFAULT_DOCK_LAYOUT,
};

export const useProjectStore = create<ProjectState>()((set, get) => ({
  ...emptyState,
  setProjectMeta: (name, description = "") =>
    set({ name, description, isDirty: true }),
  setMapView: (mapView) => set({ mapView, isDirty: true }),
  setDockLayout: (dockLayout) => set({ dockLayout, isDirty: true }),
  setSettings: (patch) =>
    set((s) => ({ settings: { ...s.settings, ...patch }, isDirty: true })),
  addLayer: (type, name) => {
    const order = get().layers.length;
    const layer = createDefaultLayer(
      type,
      name ?? `${type}-${order + 1}`,
      order,
    );
    set((s) => ({ layers: [...s.layers, layer], isDirty: true }));
    return layer.id;
  },
  removeLayer: (id) =>
    set((s) => ({
      layers: removeLayerFromTree(s.layers, id),
      isDirty: true,
    })),
  updateLayer: (id, patch) =>
    set((s) => ({
      layers: s.layers.map((l) =>
        l.id === id ? ({ ...l, ...patch } as LayerNode) : l,
      ),
      isDirty: true,
    })),
  setLayers: (layers) => set({ layers, isDirty: true }),
  markSaved: () => set({ isDirty: false }),
  resetProject: (payload) =>
    set({
      id: payload.id,
      name: payload.name,
      description: payload.description ?? "",
      layers: payload.layers ?? [],
      mapView: payload.mapView ?? DEFAULT_MAP_VIEW,
      settings: payload.settings ?? DEFAULT_PROJECT_SETTINGS,
      dockLayout: payload.dockLayout ?? DEFAULT_DOCK_LAYOUT,
      isDirty: false,
    }),
  clearProject: () => set(emptyState),
}));
