import { create } from "zustand";

export type EditTool =
  | "create-point"
  | "create-line"
  | "create-polygon"
  | "move"
  | "rotate"
  | "scale"
  | "mirror"
  | "copy"
  | "paste"
  | "delete"
  | "offset"
  | "trim"
  | "extend"
  | "fillet"
  | "chamfer"
  | "explode"
  | "join"
  | null;

export type SnapMode =
  | "vertex"
  | "edge"
  | "midpoint"
  | "endpoint"
  | "intersection"
  | "grid"
  | "angle"
  | "distance";

export interface EditorStoreState {
  activeTool: EditTool;
  snapEnabled: boolean;
  snapModes: SnapMode[];
  snapToleranceM: number;
  setActiveTool: (tool: EditTool) => void;
  setSnapEnabled: (enabled: boolean) => void;
  toggleSnapMode: (mode: SnapMode) => void;
  setSnapToleranceM: (toleranceM: number) => void;
}

const DEFAULT_SNAP_MODES: SnapMode[] = [
  "vertex",
  "edge",
  "midpoint",
  "endpoint",
  "intersection",
];

export const useEditorStore = create<EditorStoreState>()((set) => ({
  activeTool: null,
  snapEnabled: true,
  snapModes: DEFAULT_SNAP_MODES,
  snapToleranceM: 0.5,

  setActiveTool: (activeTool) => set({ activeTool }),
  setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
  toggleSnapMode: (mode) =>
    set((s) => {
      const has = s.snapModes.includes(mode);
      const snapModes = has
        ? s.snapModes.filter((m) => m !== mode)
        : [...s.snapModes, mode];
      return { snapModes };
    }),
  setSnapToleranceM: (snapToleranceM) => set({ snapToleranceM }),
}));
