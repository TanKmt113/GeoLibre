# Contract: Worker Manager

**Package**: `@survey/workers`  
**Version**: 1.0.0 (Phase 1)

## Overview

Routes CPU-bound work off the main UI thread. Phase 1 implements infrastructure + stub workers only.

## Message protocol

All messages use discriminated union on `kind`:

```typescript
// Main → Worker
type WorkerRequest =
  | { kind: "run"; jobId: string; type: WorkerType; payload: unknown }
  | { kind: "cancel"; jobId: string };

// Worker → Main
type WorkerResponse =
  | { kind: "progress"; jobId: string; percent: number; stage?: string }
  | { kind: "complete"; jobId: string; result: unknown }
  | { kind: "error"; jobId: string; message: string };
```

## WorkerType (Phase 1 stubs)

| Type | Worker entry | Phase 1 behavior |
|------|--------------|------------------|
| `coordinate` | `workers/coordinate.worker.ts` | 2s mock delay, returns `{ ok: true }` |
| `duckdb` | `workers/duckdb.worker.ts` | mock progress stages |
| `cad` | `workers/cad.worker.ts` | mock |
| `lidar` | `workers/lidar.worker.ts` | mock |
| `raster` | `workers/raster.worker.ts` | mock |

## WorkerManager API

| Method | Signature | Behavior |
|--------|-----------|----------|
| `register` | `(type: WorkerType, url: URL) => void` | Register worker script URL |
| `run` | `(type, payload) => Promise<unknown>` | Queue job, return result |
| `cancel` | `(jobId: string) => void` | Send cancel to worker |
| `getJob` | `(jobId: string) => WorkerJob \| undefined` | Snapshot for UI |

## Job lifecycle

```
queued → running → completed | failed | cancelled
```

- On `run`: emit `worker.started` via EventBus
- On `progress`: emit `worker.progress`
- On `complete`/`error`: emit `worker.finished`; update task queue

## Pooling

- One worker instance per `WorkerType` (lazy spawn)
- Jobs of same type serialized per worker in Phase 1; concurrent multi-job in Phase 2

## Main thread guard

`WorkerManager.assertNotOnMainThread(workFn)` — dev-only throw if heavy sync work detected in UI code paths.

## Vite bundling

Workers imported via `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })`.

## Logging

Worker messages logged through `WorkerLogger` when `logging.worker` enabled (AppSettings).

## Future integration

Real engines replace stub `run` handlers without changing `WorkerManager` public API or message kinds.
