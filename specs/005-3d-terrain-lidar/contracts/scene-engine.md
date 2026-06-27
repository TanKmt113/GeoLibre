# Contract: Scene Engine

**Package**: `@survey/scene`

## SceneEngine

```typescript
interface SceneEngine {
  getViewMode(): ViewMode;
  setViewMode(mode: ViewMode): Promise<void>;
  getCamera(): CameraState;
  setCamera(state: Partial<CameraState>, animate?: boolean): void;
  saveBookmark(name: string): CameraBookmark;
  restoreBookmark(id: string): void;
  setLighting(enabled: boolean, options?: LightingOptions): void;
  setFog(enabled: boolean, density?: number): void;
}

type ViewMode = "2d" | "2.5d" | "3d";
type CameraState = {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
  projection: "perspective" | "orthographic";
};
```

## Events (EventBus)

- `scene.modeChanged` — `{ mode, previousMode }`
- `scene.cameraChanged` — `{ camera }`
- `scene.bookmarkSaved` — `{ bookmark }`

## FR mapping

FR-001–FR-005, SC-001
