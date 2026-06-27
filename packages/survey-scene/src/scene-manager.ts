import type { createEventBus } from "@survey/core";
import { useSceneStore } from "@survey/core";
import type maplibregl from "maplibre-gl";
import { bookmarkToCamera, createBookmark } from "./camera-bookmarks.js";
import { applySceneFog, applySceneLighting } from "./scene-lighting.js";
import type {
  CameraBookmark,
  CameraState,
  LightingOptions,
  ViewMode,
} from "./types.js";
import { applyViewPreset, type ViewPresetId } from "./view-presets.js";

const VIEW_MODE_PITCH: Record<ViewMode, number> = {
  "2d": 0,
  "2.5d": 45,
  "3d": 60,
};

function whenStyleReady(map: maplibregl.Map, fn: () => void): void {
  if (map.isStyleLoaded()) {
    fn();
    return;
  }
  map.once("load", fn);
}

function buildCameraOptions(
  state: Partial<CameraState>,
): maplibregl.CameraOptions | null {
  const opts: maplibregl.CameraOptions = {};
  if (state.center) opts.center = state.center;
  if (state.zoom !== undefined) opts.zoom = state.zoom;
  if (state.bearing !== undefined) opts.bearing = state.bearing;
  if (state.pitch !== undefined) opts.pitch = state.pitch;
  return Object.keys(opts).length > 0 ? opts : null;
}

export class SceneManager {
  private map: maplibregl.Map | null = null;
  private onMapLoad: (() => void) | null = null;

  constructor(private readonly bus: ReturnType<typeof createEventBus>) {}

  bindMap(map: maplibregl.Map): void {
    this.unbindMap();
    this.map = map;
    const sync = () => {
      if (this.map !== map) return;
      const mode = useSceneStore.getState().viewMode;
      this.applyViewModePitch(mode, false);
      applySceneLighting(map, useSceneStore.getState().lightingEnabled);
      if (useSceneStore.getState().fogEnabled) {
        applySceneFog(map, true, useSceneStore.getState().fogDensity);
      }
    };
    this.onMapLoad = sync;
    whenStyleReady(map, sync);
  }

  unbindMap(): void {
    if (this.map && this.onMapLoad) {
      this.map.off("load", this.onMapLoad);
    }
    this.onMapLoad = null;
    this.map = null;
  }

  getViewMode(): ViewMode {
    return useSceneStore.getState().viewMode;
  }

  async setViewMode(mode: ViewMode): Promise<void> {
    const previousMode = useSceneStore.getState().viewMode;
    if (mode === previousMode) return;
    useSceneStore.getState().setViewMode(mode);
    this.applyViewModePitch(mode, true);
    this.bus.publish("scene.modeChanged", { mode, previousMode });
  }

  getCamera(): CameraState {
    const map = this.map;
    if (!map || !map.isStyleLoaded()) {
      const view = useSceneStore.getState();
      return {
        center: [0, 0],
        zoom: 0,
        bearing: 0,
        pitch: VIEW_MODE_PITCH[view.viewMode],
        projection: view.projection,
      };
    }
    const c = map.getCenter();
    return {
      center: [c.lng, c.lat],
      zoom: map.getZoom(),
      bearing: map.getBearing(),
      pitch: map.getPitch(),
      projection: useSceneStore.getState().projection,
    };
  }

  setCamera(state: Partial<CameraState>, animate = true): void {
    const map = this.map;
    if (!map) return;
    const opts = buildCameraOptions(state);
    if (!opts) return;

    const apply = () => {
      if (!this.map) return;
      if (animate) {
        map.easeTo({ ...opts, duration: 500 });
      } else {
        map.jumpTo(opts);
      }
      this.bus.publish("scene.cameraChanged", { camera: this.getCamera() });
    };

    whenStyleReady(map, apply);
  }

  saveBookmark(name: string): CameraBookmark {
    const bookmark = createBookmark(name, this.getCamera());
    useSceneStore.getState().addBookmark(bookmark);
    useSceneStore.getState().setActiveBookmark(bookmark.id);
    this.bus.publish("scene.bookmarkSaved", { bookmark });
    return bookmark;
  }

  restoreBookmark(id: string): void {
    const bookmark = useSceneStore
      .getState()
      .bookmarks.find((b) => b.id === id);
    if (!bookmark) return;
    useSceneStore.getState().setActiveBookmark(id);
    this.setCamera(bookmarkToCamera(bookmark));
  }

  removeBookmark(id: string): void {
    useSceneStore.getState().removeBookmark(id);
  }

  applyPreset(preset: ViewPresetId): void {
    const patch = applyViewPreset(this.getCamera(), preset);
    this.setCamera(patch);
  }

  setLighting(enabled: boolean, options?: LightingOptions): void {
    useSceneStore.getState().setLighting(enabled);
    const map = this.map;
    if (!map) return;
    whenStyleReady(map, () => {
      if (this.map) applySceneLighting(map, enabled, options);
    });
  }

  setFog(enabled: boolean, density?: number): void {
    useSceneStore.getState().setFog(enabled, density);
    const map = this.map;
    if (!map) return;
    whenStyleReady(map, () => {
      if (this.map) applySceneFog(map, enabled, density);
    });
  }

  private applyViewModePitch(mode: ViewMode, animate: boolean): void {
    const pitch = VIEW_MODE_PITCH[mode];
    const map = this.map;
    if (map?.isStyleLoaded() && Math.abs(map.getPitch() - pitch) < 0.01) {
      return;
    }
    this.setCamera({ pitch }, animate);
  }
}
