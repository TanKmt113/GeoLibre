import { create } from "zustand";
import {
  DEFAULT_SCENE_CONFIG,
  type CameraBookmark,
  type SceneConfig,
  type ViewMode,
} from "../types/phase5.js";

export interface SceneStoreState extends SceneConfig {
  setViewMode: (mode: ViewMode) => void;
  setProjection: (projection: SceneConfig["projection"]) => void;
  setLighting: (enabled: boolean) => void;
  setFog: (enabled: boolean, density?: number) => void;
  addBookmark: (bookmark: CameraBookmark) => void;
  removeBookmark: (id: string) => void;
  setActiveBookmark: (id: string | null) => void;
  loadConfig: (config: Partial<SceneConfig>) => void;
  reset: () => void;
}

export const useSceneStore = create<SceneStoreState>()((set) => ({
  ...DEFAULT_SCENE_CONFIG,

  setViewMode: (viewMode) => set({ viewMode }),
  setProjection: (projection) => set({ projection }),
  setLighting: (lightingEnabled) => set({ lightingEnabled }),
  setFog: (fogEnabled, fogDensity) => set({ fogEnabled, fogDensity }),
  addBookmark: (bookmark) =>
    set((s) => ({
      bookmarks: [...s.bookmarks.filter((b) => b.id !== bookmark.id), bookmark].slice(
        0,
        50,
      ),
    })),
  removeBookmark: (id) =>
    set((s) => ({
      bookmarks: s.bookmarks.filter((b) => b.id !== id),
      activeBookmarkId: s.activeBookmarkId === id ? null : s.activeBookmarkId,
    })),
  setActiveBookmark: (activeBookmarkId) => set({ activeBookmarkId }),
  loadConfig: (config) => set((s) => ({ ...s, ...config })),
  reset: () => set({ ...DEFAULT_SCENE_CONFIG }),
}));
