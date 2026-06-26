# Data Model: Geospatial Processing Engine (Phase 3)

**Branch**: `003-geospatial-processing-engine` | **Date**: 2026-06-26  
**Extends**: `specs/002-data-import-layer/data-model.md`

## Schema version

- **Previous**: `1.1.0` (Phase 2)
- **Current**: `1.2.0`
- **Storage key prefix**: unchanged `geolibre-survey:v1:` (version inside JSON)

---

## Migration 1.1.0 → 1.2.0

| Change | Action |
|--------|--------|
| `LayerMetadata` | Add `duckdbTableId`, `crsAssignment`, `spatialIndexRevision` |
| `ProjectSettings` | Add `developerMode`, `workerPoolSize` (default 2) |
| `WorkerType` | Add `duckdb`, `transform`, `geometry`, `export`, `validate` |
| Processing jobs | Optional persisted audit trail `processingJobSummaries[]` (last 20) |
| FeatureStore | Unchanged storage model; large layers may be map-subset only |

---

## Entity: DuckDBSession

Runtime analytical database binding (one per app session).

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | Session UUID |
| `status` | `"idle" \| "initializing" \| "ready" \| "error"` | yes | |
| `workerId` | `string` | no | DuckDB worker instance |
| `registeredTables` | `string[]` | yes | Table names |
| `memoryEstimateMb` | `number` | no | Diagnostic |

---

## Entity: TableRegistration

Maps layer or import to DuckDB table.

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `tableId` | `string` | yes | `layer_<uuid>` pattern |
| `layerId` | `string` | yes | FK to Layer |
| `sourceFormat` | `string` | yes | geojson, csv, excel, shapefile |
| `rowCount` | `number` | yes | ≥ 0 |
| `columns` | `ColumnSchema[]` | yes | name + inferred type |
| `registeredAt` | `number` | yes | epoch ms |

### ColumnSchema

| Field | Type | Required |
|-------|------|----------|
| `name` | `string` | yes |
| `sqlType` | `string` | yes | DuckDB type |
| `nullable` | `boolean` | yes |

---

## Entity: QueryJob

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | UUID |
| `tableId` | `string` | yes | |
| `sql` | `string` | yes | Parameterized template |
| `params` | `unknown[]` | no | Bound values |
| `status` | `JobStatus` | yes | |
| `rowCount` | `number` | no | Result size |
| `durationMs` | `number` | no | |
| `error` | `string` | no | |

---

## Entity: AttributeTableState (extends Phase 2)

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `layerId` | `string` | yes | |
| `tableId` | `string` | yes | DuckDB table |
| `whereClause` | `string` | no | Safe SQL fragment |
| `orderBy` | `string` | no | Column + direction |
| `searchText` | `string` | no | Quick search |
| `visibleColumns` | `string[]` | yes | |
| `frozenColumns` | `string[]` | yes | |
| `pageSize` | `number` | yes | default 100 |
| `offset` | `number` | yes | |

---

## Entity: ProjectionDefinition

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | e.g. `vn2000-hn-3` |
| `label` | `string` | yes | Human name |
| `epsg` | `number` | no | When known |
| `wkt` | `string` | no | PROJ/WKT string |
| `proj4` | `string` | no | proj4 definition |
| `centralMeridian` | `number` | no | degrees |
| `falseEasting` | `number` | no | |
| `falseNorthing` | `number` | no | |
| `scaleFactor` | `number` | no | |
| `ellipsoid` | `string` | no | |
| `datum` | `string` | no | |
| `zoneType` | `"3" \| "6" \| null` | no | VN-2000 |
| `provinceCode` | `string` | no | ISO/VN code |

---

## Entity: CrsAssignment

Persisted per layer (schema 1.2.0).

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `projectionId` | `string` | yes | FK ProjectionDefinition |
| `source` | `"detected" \| "user" \| "prj" \| "default"` | yes | |
| `confidence` | `number` | no | 0–1 |
| `assignedAt` | `number` | yes | epoch ms |

---

## Entity: TransformationJob

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | UUID |
| `type` | `"coordinate-batch"` | yes | |
| `sourceCrs` | `string` | yes | projection id |
| `targetCrs` | `string` | yes | |
| `inputLayerId` | `string` | yes | |
| `outputLayerId` | `string` | no | on complete |
| `status` | `JobStatus` | yes | |
| `progress` | `number` | yes | 0–100 |
| `totalPoints` | `number` | yes | |
| `processedPoints` | `number` | yes | checkpoint cursor |
| `successCount` | `number` | yes | |
| `failureCount` | `number` | yes | |
| `failures` | `TransformFailure[]` | no | capped list |
| `checkpointKey` | `string` | no | IndexedDB key |
| `priority` | `"high" \| "normal" \| "low"` | yes | |

### TransformFailure

| Field | Type | Required |
|-------|------|----------|
| `featureId` | `string` | no |
| `rowIndex` | `number` | no |
| `reason` | `string` | yes |

---

## Entity: SpatialIndex

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `layerId` | `string` | yes | |
| `revision` | `number` | yes | matches feature revision |
| `featureCount` | `number` | yes | |
| `bounds` | `BBox` | yes | |

---

## Entity: ValidationReport

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | |
| `layerId` | `string` | yes | |
| `status` | `JobStatus` | yes | |
| `findings` | `ValidationFinding[]` | yes | |
| `summary` | `Record<string, number>` | yes | counts by type |
| `createdAt` | `number` | yes | |

### ValidationFinding

| Field | Type | Required |
|-------|------|----------|
| `code` | `string` | yes | e.g. `SELF_INTERSECTION` |
| `severity` | `"error" \| "warning"` | yes |
| `message` | `string` | yes |
| `featureId` | `string` | no |
| `rowIndex` | `number` | no |
| `location` | `BBox \| [number, number]` | no |

---

## Entity: ExportJob

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | |
| `format` | `ExportFormat` | yes | |
| `scope` | `"layer" \| "selection" \| "query"` | yes | |
| `sourceLayerId` | `string` | yes | |
| `querySql` | `string` | no | when scope=query |
| `targetCrs` | `string` | no | |
| `status` | `JobStatus` | yes | |
| `outputFileName` | `string` | no | |
| `progress` | `number` | yes | |

### ExportFormat

`geojson` | `csv` | `excel` | `kml` | `gpx` | `shapefile` (stub) | `dxf` (stub) | `dwg` (stub)

---

## Entity: ProcessingTask (generalized WorkerJob)

Extends Phase 2 `WorkerJob`:

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `priority` | `number` | yes | higher first |
| `retryCount` | `number` | yes | |
| `maxRetries` | `number` | yes | default 2 |
| `resumeToken` | `string` | no | IndexedDB |
| `workerType` | `WorkerType` | yes | extended enum |

---

## Relationships

```text
Project 1──* Layer
Layer 1──1 TableRegistration (optional, when analytical)
Layer 1──1 CrsAssignment (optional until wizard complete)
Layer 1──1 SpatialIndex (runtime)
Layer 1──* TransformationJob (input)
TransformationJob *──1 ProjectionDefinition (source/target)
ExportJob *──1 Layer
QueryJob *──1 TableRegistration
DuckDBSession 1──* TableRegistration
```

---

## State transitions (TransformationJob)

```text
queued → running → completed
running → failed → queued (retry)
running → cancelled
cancelled → running (resume, if checkpoint exists)
```
