# Contract: Import Worker Protocol

**Package**: `@survey/workers` + per-format worker entry files  
**Version**: 1.0.0 (Phase 2)

## Worker registration

```typescript
// In app bootstrap (providers.tsx)
workerManager.registerImportWorker("geojson", new URL("./workers/import/geojson.worker.ts", import.meta.url).href);
workerManager.registerImportWorker("csv", new URL("./workers/import/csv.worker.ts", import.meta.url).href);
// ... topojson, kml, gpx, excel
```

Extend `WorkerType`:

```typescript
export type WorkerType =
  | "coordinate" | "duckdb" | "cad" | "lidar" | "raster"
  | "import";
```

`WorkerJob` for import sets `type: "import"` and `formatId` in `result` metadata.

## Request messages (Main → Worker)

```typescript
type ImportWorkerRequest =
  | { kind: "preview"; jobId: string; formatId: string; buffer: ArrayBuffer; options: ImportUserOptions }
  | { kind: "parse"; jobId: string; formatId: string; buffer: ArrayBuffer; options: ImportUserOptions }
  | { kind: "cancel"; jobId: string };
```

## Response messages (Worker → Main)

```typescript
type ImportWorkerResponse =
  | { kind: "progress"; jobId: string; percent: number; stage: string }
  | { kind: "preview-result"; jobId: string; preview: ImportPreviewPayload }
  | { kind: "parse-result"; jobId: string; features: GeoFeature[]; meta: ParseMeta }
  | { kind: "error"; jobId: string; code: ImportErrorCode; message: string };
```

## Chunked large files

For files exceeding threshold, main thread sends multiple `parse` messages:

```typescript
{ kind: "parse-chunk"; jobId: string; chunkIndex: number; totalChunks: number; buffer: ArrayBuffer }
```

Worker returns `{ kind: "parse-chunk-result"; jobId; chunkIndex; features: GeoFeature[] }`.

## Cancellation

Worker checks `cancelledJobs: Set<string>` between chunks; responds with `error` code `CANCELLED`.

## Bundling

Each worker is a separate Vite entry (`*.worker.ts`) so SheetJS loads only in `excel.worker.ts`.
