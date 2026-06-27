import { create } from "zustand";

export type MeasureType =
  | "distance"
  | "area"
  | "perimeter"
  | "bearing"
  | "azimuth"
  | "slope"
  | "elevation"
  | "coordinate"
  | "profile"
  | "crossSection"
  | "distance3d"
  | "area3d"
  | "height3d"
  | "volume3d"
  | "cut"
  | "fill"
  | "bearing3d"
  | "profile3d";

export interface SurveyMeasurement {
  id: string;
  type: MeasureType;
  value: number | Record<string, number>;
  units: string;
  geometry?: GeoJSON.Geometry;
  crs: string;
  timestamp: number;
  layerId?: string;
  /** Phase 5 — 3D measurement fields */
  dimension?: "2d" | "3d";
  positions3d?: [number, number, number][];
  elevationDeltaM?: number;
  volumeM3?: number;
  cutM3?: number;
  fillM3?: number;
  bearingDeg?: number;
}

export interface MeasurementStoreState {
  measurements: SurveyMeasurement[];
  addMeasurement: (measurement: SurveyMeasurement) => void;
  clearMeasurements: () => void;
  removeMeasurement: (id: string) => void;
}

const MAX_MEASUREMENTS = 200;

export const useMeasurementStore = create<MeasurementStoreState>()((set) => ({
  measurements: [],

  addMeasurement: (measurement) =>
    set((s) => ({
      measurements: [measurement, ...s.measurements].slice(0, MAX_MEASUREMENTS),
    })),

  clearMeasurements: () => set({ measurements: [] }),

  removeMeasurement: (id) =>
    set((s) => ({
      measurements: s.measurements.filter((m) => m.id !== id),
    })),
}));
