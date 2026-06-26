# Contract: Geometry Engine

**Package**: `@survey/geometry` | **Worker**: `geometry.worker.ts`

## GeometryEngine

```typescript
type GeometryOp =
  | "distance" | "area" | "bearing" | "azimuth"
  | "intersection" | "buffer" | "union" | "difference"
  | "centroid" | "envelope" | "convexHull" | "nearestPoint";

interface GeometryEngine {
  run<T extends GeometryOp>(op: T, input: GeometryInputMap[T]): Promise<GeometryResultMap[T]>;
}

interface GeometryInputMap {
  distance: { from: GeoJSON.Position; to: GeoJSON.Position; units?: Units };
  area: { geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon; units?: Units };
  bearing: { from: GeoJSON.Position; to: GeoJSON.Position };
  azimuth: { from: GeoJSON.Position; to: GeoJSON.Position };
  buffer: { geometry: GeoJSON.Geometry; distance: number; units?: Units };
  union: { features: GeoJSON.Feature[] };
  difference: { a: GeoJSON.Feature; b: GeoJSON.Feature };
  centroid: { geometry: GeoJSON.Geometry };
  envelope: { geometry: GeoJSON.Geometry };
  convexHull: { features: GeoJSON.Feature[] };
  nearestPoint: { point: GeoJSON.Position; features: GeoJSON.Feature[] };
  intersection: { a: GeoJSON.Geometry; b: GeoJSON.Geometry };
}
```

## Implementation strategy

- **Default**: Turf.js functions in worker when `featureCount > threshold` or `vertexCount > 500`
- **WASM**: `WasmBridge.call("geometry", op, input)` when module loaded

## Results

```typescript
interface MeasurementResult {
  value: number;
  units: string;
  geometry?: GeoJSON.Geometry; // overlay for buffer, union, etc.
}
```

## Events

- `geometry.started` `{ jobId, op }`
- `geometry.completed` `{ jobId, result }`
- `geometry.failed` `{ jobId, message }`
