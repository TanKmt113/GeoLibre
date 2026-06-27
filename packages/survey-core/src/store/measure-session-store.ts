import { create } from "zustand";

export type ActiveMeasureTool =
  | "distance"
  | "area"
  | "bearing"
  | "profile"
  | null;

export interface MeasureSessionState {
  activeTool: ActiveMeasureTool;
  points: [number, number][];
  setActiveTool: (tool: ActiveMeasureTool) => void;
  addPoint: (point: [number, number]) => void;
  clearPoints: () => void;
  reset: () => void;
}

export const useMeasureSessionStore = create<MeasureSessionState>()((set) => ({
  activeTool: null,
  points: [],

  setActiveTool: (activeTool) => set({ activeTool, points: [] }),

  addPoint: (point) =>
    set((s) => ({ points: [...s.points, point] })),

  clearPoints: () => set({ points: [] }),

  reset: () => set({ activeTool: null, points: [] }),
}));
