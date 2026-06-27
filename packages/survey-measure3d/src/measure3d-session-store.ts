import { create } from "zustand";
import type { Measure3DTool } from "./types.js";

export interface Measure3dSessionState {
  activeTool: Measure3DTool | null;
  points: [number, number, number][];
  setActiveTool: (tool: Measure3DTool | null) => void;
  addPoint: (pt: [number, number, number]) => void;
  clearPoints: () => void;
  reset: () => void;
}

export const useMeasure3dSessionStore = create<Measure3dSessionState>()((set) => ({
  activeTool: null,
  points: [],
  setActiveTool: (activeTool) => set({ activeTool, points: [] }),
  addPoint: (pt) => set((s) => ({ points: [...s.points, pt] })),
  clearPoints: () => set({ points: [] }),
  reset: () => set({ activeTool: null, points: [] }),
}));
