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
  | "crossSection";

export interface SurveyMeasurement {
  id: string;
  type: MeasureType;
  value: number | Record<string, number>;
  units: string;
  geometry?: GeoJSON.Geometry;
  crs: string;
  timestamp: number;
  layerId?: string;
}

export interface MeasurementStoreState {
  measurements: SurveyMeasurement[];
  addMeasurement: (measurement: SurveyMeasurement) => void;
  clearMeasurements: () => void;
  removeMeasurement: (id: string) => void;
}

export const useMeasurementStore = create<MeasurementStoreState>()((set) => ({
  measurements: [],

  addMeasurement: (measurement) =>
    set((s) => ({ measurements: [measurement, ...s.measurements] })),

  clearMeasurements: () => set({ measurements: [] }),

  removeMeasurement: (id) =>
    set((s) => ({
      measurements: s.measurements.filter((m) => m.id !== id),
    })),
}));
