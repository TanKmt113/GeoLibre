import { create } from "zustand";
import type { BBox3D, PointColorMode } from "../types/phase5.js";
import type { JobStatus } from "../types/index.js";

export interface PointCloudDatasetState {
  id: string;
  layerId: string;
  sourceUri: string;
  format: "las" | "laz" | "copc" | "ept";
  status: JobStatus;
  pointCount?: number;
  bounds?: BBox3D;
}

export interface LidarStoreState {
  datasets: Record<string, PointCloudDatasetState>;
  activeLayerId: string | null;
  colorMode: PointColorMode;
  pointSize: number;
  edlEnabled: boolean;
  clippingBox: BBox3D | null;
  upsertDataset: (dataset: PointCloudDatasetState) => void;
  removeDataset: (id: string) => void;
  setActiveLayer: (layerId: string | null) => void;
  setColorMode: (mode: PointColorMode) => void;
  setPointSize: (px: number) => void;
  setEdlEnabled: (enabled: boolean) => void;
  setClippingBox: (box: BBox3D | null) => void;
}

export const useLidarStore = create<LidarStoreState>()((set) => ({
  datasets: {},
  activeLayerId: null,
  colorMode: "elevation",
  pointSize: 2,
  edlEnabled: false,
  clippingBox: null,

  upsertDataset: (dataset) =>
    set((s) => ({ datasets: { ...s.datasets, [dataset.id]: dataset } })),
  removeDataset: (id) =>
    set((s) => {
      const { [id]: _, ...rest } = s.datasets;
      return { datasets: rest };
    }),
  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  setColorMode: (colorMode) => set({ colorMode }),
  setPointSize: (pointSize) => set({ pointSize }),
  setEdlEnabled: (edlEnabled) => set({ edlEnabled }),
  setClippingBox: (clippingBox) => set({ clippingBox }),
}));
