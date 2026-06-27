import type { createEventBus } from "@survey/core";
import { SceneManager } from "./scene-manager.js";
import type {
  CameraBookmark,
  CameraState,
  LightingOptions,
  ViewMode,
} from "./types.js";
import type { ViewPresetId } from "./view-presets.js";

/** Scene engine facade per contracts/scene-engine.md */
export class SceneEngine {
  constructor(private readonly manager: SceneManager) {}

  getViewMode(): ViewMode {
    return this.manager.getViewMode();
  }

  setViewMode(mode: ViewMode): Promise<void> {
    return this.manager.setViewMode(mode);
  }

  getCamera(): CameraState {
    return this.manager.getCamera();
  }

  setCamera(state: Partial<CameraState>, animate?: boolean): void {
    this.manager.setCamera(state, animate);
  }

  saveBookmark(name: string): CameraBookmark {
    return this.manager.saveBookmark(name);
  }

  restoreBookmark(id: string): void {
    this.manager.restoreBookmark(id);
  }

  removeBookmark(id: string): void {
    this.manager.removeBookmark(id);
  }

  applyPreset(preset: ViewPresetId): void {
    this.manager.applyPreset(preset);
  }

  setLighting(enabled: boolean, options?: LightingOptions): void {
    this.manager.setLighting(enabled, options);
  }

  setFog(enabled: boolean, density?: number): void {
    this.manager.setFog(enabled, density);
  }

  bindMap(map: Parameters<SceneManager["bindMap"]>[0]): void {
    this.manager.bindMap(map);
  }

  unbindMap(): void {
    this.manager.unbindMap();
  }
}

export function createSceneStack(bus: ReturnType<typeof createEventBus>): {
  engine: SceneEngine;
  manager: SceneManager;
} {
  const manager = new SceneManager(bus);
  const engine = new SceneEngine(manager);
  return { engine, manager };
}
