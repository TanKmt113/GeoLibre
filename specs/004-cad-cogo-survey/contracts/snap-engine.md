# Contract: Snap Engine

**Package**: `@survey/snap` | **Overlay**: `@survey/map/snap-overlay.ts`

## SnapEngine

```typescript
interface SnapEngine {
  configure(config: SnapConfiguration): void;
  rebuildIndex(layers: LayerSnapshot[]): Promise<void>;
  hitTest(cursor: GeoJSON.Position, context: SnapContext): SnapHit | null;
  getGuides(cursor: GeoJSON.Position, hit: SnapHit | null): SnapGuide[];
}

interface SnapContext {
  activeModes: SnapMode[];
  excludeFeatureIds?: string[];
  basePoint?: GeoJSON.Position;    // for angle/distance snap
}

interface SnapHit {
  mode: SnapMode;
  position: GeoJSON.Position;
  featureId?: string;
  vertexIndex?: number;
  distanceM: number;
}

interface SnapGuide {
  type: "line" | "arc" | "point";
  geometry: GeoJSON.Geometry;
  label?: string;
}
```

## Index

- Built from `@survey/spatial` Flatbush per visible editable layer
- Rebuild on layer geometry change (debounced 100 ms)
- Tolerance from `SnapConfiguration.toleranceM`

## Integration points

| Workflow | Snap usage |
|----------|------------|
| Map draw | `hitTest` on pointer move |
| Parcel editor | vertex move/add |
| COGO pick | control point acquisition |
| CAD edit | trim/extend reference |

## Performance

Target: **&lt;16 ms** hit test at 50k indexed vertices (SC implicit).

## Events

- `snap.acquired` `{ mode, position }` (debug/dev only)
