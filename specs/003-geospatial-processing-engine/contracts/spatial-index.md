# Contract: Spatial Index

**Package**: `@survey/spatial`

## SpatialIndex

```typescript
interface SpatialIndex {
  build(layerId: string, features: GeoFeature[]): Promise<void>;
  rebuildIfStale(layerId: string, revision: number): Promise<void>;
  queryBBox(bbox: BBox): string[];           // feature ids
  queryViewport(bounds: BBox): string[];
  nearest(point: [number, number], k?: number): string[];
  hitTest(point: [number, number], tolerancePx: number, map: MapRef): string | null;
  destroy(layerId: string): void;
}
```

## Implementation

- **Library**: Flatbush (static bulk index)
- **Rebuild trigger**: `featureRevision` change on layer
- **Storage**: In-memory per layer; not persisted to project file

## Integration

- `LayerSyncController` calls `rebuildIfStale` after sync
- `feature-query.ts` uses index when `featureCount > 5000`
- Map click handler: `hitTest` before `queryRenderedFeatures` fallback

## Performance targets

- Nearest query: &lt;50 ms for 50k points (SC-005)
- Viewport query: &lt;100 ms for 100k points
