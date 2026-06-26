# Contract: Topology Engine

**Package**: `@survey/topology` | **Worker**: `topology.worker.ts`

## TopologyEngine

```typescript
type TopologyOp =
  | "union" | "difference" | "buffer" | "intersection"
  | "split" | "merge" | "validate" | "repair";

interface TopologyEngine {
  run<T extends TopologyOp>(op: T, input: TopologyInputMap[T]): Promise<TopologyResultMap[T]>;
}

interface TopologyInputMap {
  union: { features: GeoJSON.Feature[] };
  difference: { a: GeoJSON.Feature; b: GeoJSON.Feature };
  buffer: { feature: GeoJSON.Feature; distance: number; units?: Units };
  intersection: { a: GeoJSON.Feature; b: GeoJSON.Feature };
  split: { polygon: GeoJSON.Feature; cutter: GeoJSON.LineString };
  merge: { features: GeoJSON.Feature[] };
  validate: { features: GeoJSON.Feature[] };
  repair: { feature: GeoJSON.Feature; strategy?: RepairStrategy };
}
```

## TopologyValidationReport

```typescript
interface TopologyValidationReport {
  valid: boolean;
  issues: TopologyIssue[];
}

interface TopologyIssue {
  featureId: string;
  code: "self-intersection" | "overlap" | "gap" | "ring-orientation" | "duplicate-vertex";
  geometry?: GeoJSON.Geometry;
  message: string;
}
```

## Implementation

- **Default**: JSTS via `jsts-adapter.ts` in worker when `featureCount > 1` or `vertexCount > 500`
- **Lightweight**: delegate single-feature validate to `@survey/geometry` on main thread
- **Repair**: never auto-commit; return suggested geometry for user approval

## Worker protocol

```typescript
type TopologyWorkerRequest = {
  type: "run";
  jobId: string;
  op: TopologyOp;
  input: unknown;
  signal?: AbortSignal;
};
```

## Events

- `topology.started` `{ jobId, op }`
- `topology.progress` `{ jobId, percent }`
- `topology.completed` `{ jobId, outputCount }`
- `topology.failed` `{ jobId, message }`

## WASM

`WasmModuleId` extended with `topology` — JS default in Phase 4.
