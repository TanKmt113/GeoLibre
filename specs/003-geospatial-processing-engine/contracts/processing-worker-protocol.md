# Contract: Processing Worker Protocol

**Package**: `@survey/workers`

Extends Phase 2 import protocol with processing worker types.

## Worker types

| Type | Worker file | Purpose |
|------|-------------|---------|
| `duckdb` | `duckdb.worker.ts` | SQL, table registration |
| `transform` | `transform.worker.ts` | Batch coordinate conversion |
| `geometry` | `geometry.worker.ts` | Turf/WASM geometry ops |
| `export` | `export.worker.ts` | Chunked file export |
| `validate` | `validate.worker.ts` | Data validation scan |
| `import` | `import/*.worker.ts` | Phase 2 + shapefile |

## Base request

```typescript
type ProcessingRequest =
  | { kind: "cancel"; jobId: string }
  | DuckDBRequest
  | TransformRequest
  | GeometryRequest
  | ExportRequest
  | ValidateRequest;
```

## Common response

```typescript
type ProcessingResponse =
  | { kind: "progress"; jobId: string; percent: number; stage?: string }
  | { kind: "complete"; jobId: string; result: unknown }
  | { kind: "error"; jobId: string; code: string; message: string };
```

## DuckDB messages

```typescript
type DuckDBRequest =
  | { kind: "duckdb-init"; jobId: string }
  | { kind: "duckdb-register"; jobId: string; tableId: string; format: string; buffer: ArrayBuffer }
  | { kind: "duckdb-query"; jobId: string; sql: string; params?: unknown[] };
```

## Transform messages

```typescript
type TransformRequest = {
  kind: "transform-batch";
  jobId: string;
  sourceProjectionId: string;
  targetProjectionId: string;
  points: Array<{ id?: string; x: number; y: number }>;
  resumeFrom?: number;
};
```

## Worker pool

```typescript
interface WorkerPoolConfig {
  maxConcurrent: number;      // default 2
  priorities: Record<string, number>;
}

interface WorkerManager {
  enqueue(type: WorkerType, request: ProcessingRequest, priority?: number): Promise<unknown>;
  cancel(jobId: string): void;
  retry(jobId: string): Promise<unknown>;
  resume(jobId: string): Promise<unknown>;
  listJobs(): WorkerJob[];
}
```

## Checkpoint (IndexedDB)

Key: `geolibre-survey:checkpoint:{jobId}`  
Value: `{ cursor, successCount, failureCount, failures[], updatedAt }`
