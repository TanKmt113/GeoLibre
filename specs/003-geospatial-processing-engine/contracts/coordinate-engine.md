# Contract: Coordinate Engine

**Package**: `@survey/coords`

## CoordinateEngine

```typescript
interface CoordinateEngine {
  transform(point: [number, number], from: string, to: string): Promise<[number, number]>;
  batchTransform(input: BatchTransformInput): Promise<BatchTransformResult>;
  detectCrs(hint: CrsDetectHint): Promise<CrsDetectionResult>;
}

interface BatchTransformInput {
  jobId: string;
  points: Array<{ id?: string; x: number; y: number }>;
  sourceProjectionId: string;
  targetProjectionId: string;
  resumeFrom?: number;
  onProgress?: (percent: number) => void;
}

interface BatchTransformResult {
  jobId: string;
  points: Array<{ id?: string; x: number; y: number; error?: string }>;
  successCount: number;
  failureCount: number;
  failures: TransformFailure[];
}
```

## ProjectionRegistry

```typescript
interface ProjectionRegistry {
  register(def: ProjectionDefinition): void;
  get(id: string): ProjectionDefinition | undefined;
  list(filter?: { provinceCode?: string; zoneType?: "3" | "6" }): ProjectionDefinition[];
  lookupFromEpsg(epsg: number): ProjectionDefinition | undefined;
  lookupFromWkt(wkt: string): ProjectionDefinition | undefined;
  loadBundle(path: string): Promise<void>; // vn2000-zones.json
}
```

## ProjectionProvider (PROJ-compatible interface)

```typescript
interface ProjectionProvider {
  transform(coord: [number, number], from: string, to: string): Promise<[number, number]>;
  batchTransform(coords: [number, number][], from: string, to: string): Promise<[number, number][]>;
  registerProjection(def: ProjectionDefinition): void;
  loadDefinition(wktOrProj4: string): string; // returns id
  loadGridShift?(gridFile: ArrayBuffer): Promise<void>; // optional Phase 3
}
```

## CoordinateTransformer

Low-level adapter selected by engine:

- `Proj4Transformer` — default Phase 3
- `WasmProjTransformer` — via `@survey/wasm` when available

## VN-2000 data

File: `packages/survey-coords/data/vn2000-zones.json`  
Loaded at app bootstrap into `ProjectionRegistry`.

## Events

- `coords.transformStarted` `{ jobId }`
- `coords.transformProgress` `{ jobId, percent }`
- `coords.transformCompleted` `{ jobId, summary }`
- `coords.crsDetected` `{ layerId, projectionId, confidence }`
