import { create } from "zustand";
import type { ImportPreview } from "../types/import.js";

export interface ImportState {
  activePreview: ImportPreview | null;
  isDropTargetActive: boolean;
  isImporting: boolean;
  isPreviewRefreshing: boolean;
  importingFileName: string | null;
  setActivePreview: (preview: ImportPreview | null) => void;
  setDropTargetActive: (active: boolean) => void;
  setImporting: (active: boolean, fileName?: string | null) => void;
  setPreviewRefreshing: (active: boolean) => void;
}

export const useImportStore = create<ImportState>()((set) => ({
  activePreview: null,
  isDropTargetActive: false,
  isImporting: false,
  isPreviewRefreshing: false,
  importingFileName: null,
  setActivePreview: (activePreview) => set({ activePreview }),
  setDropTargetActive: (isDropTargetActive) => set({ isDropTargetActive }),
  setImporting: (isImporting, importingFileName = null) =>
    set({ isImporting, importingFileName }),
  setPreviewRefreshing: (isPreviewRefreshing) => set({ isPreviewRefreshing }),
}));
