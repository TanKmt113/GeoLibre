# Data Model: Data Import & Layer Engine (Phase 2)

**Branch**: `002-data-import-layer` | **Date**: 2026-06-26  
**Extends**: `specs/001-webgis-foundation/data-model.md`

## Schema version

- **Previous**: `1.0.0` (Phase 1)
- **Current**: `1.1.0`
- **Storage key prefix**: unchanged `geolibre-survey:v1:` (version inside JSON)

---

## Migration 1.0.0 → 1.1.0

| Change | Action |
|--------|--------|
| `LayerType` adds `folder` | New container type; behaves like group but UI folder icon |
| Vector `metadata` | Add optional `source`, `stats`, `crs`, `style` typed fields |
| `WorkerType` | Add `import` |
| Feature geometry | Stored in runtime `FeatureStore`, not in localStorage project blob |

---

## Entity: ImportJob

Represents one file import attempt (runtime + optional audit in task queue).

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| `id` | `string` (UUID) | yes | non-empty | |
| `type` | `"import"` | yes | literal | Worker job discriminator |
| `status` | `JobStatus` | yes | enum | queued → running → completed/failed/cancelled |
| `progress` | `number` | yes | 0–100 | |
| `stage` | `string` | no | — | e.g. `detecting`, `parsing`, `building-layer` |
| `fileName` | `string` | yes | — | Original file name |
| `fileSize` | `number` | yes | ≥ 0 | Bytes |
| `formatId` | `string` | yes | registered importer | e.g. `geojson`, `csv` |
| `layerId` | `string` | no | UUID when completed | |
| `error` | `ImportError` | no | — | Structured error on failure |
| `createdAt` | `number` | yes | epoch ms | |
| `completedAt` | `number` | no | epoch ms | |

**State transitions**:

```
queued → running → completed
running → failed
running → cancelled
failed → queued (retry)
```

---

## Entity: ImportPreview

Pre-commit UI model (not persisted).

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `jobId` | `string` | yes | Links to ImportJob |
| `fileName` | `string` | yes | |
| `fileSize` | `number` | yes | |
| `formatId` | `string` | yes | |
| `geometryType` | `GeometryType \| "mixed" \| "unknown"` | no | |
| `featureCount` | `number` | no | |
| `crs` | `CrsInfo` | no | |
| `bounds` | `BBox` | no | `[west, south, east, north]` |
| `validation` | `ValidationResult` | yes | |
| `sampleFeatures` | `GeoFeature[]` | no | Max 50 for map preview |
| `tabularPreview` | `TabularPreview` | no | CSV/Excel |
| `userOptions` | `ImportUserOptions` | yes | Delimiter, encoding, sheet, column map |

---

## Entity: ImportUserOptions

| Field | Type | Applies to |
|-------|------|------------|
| `encoding` | `"utf-8" \| "ansi"` | CSV |
| `delimiter` | `"," \| ";" \| "\t" \| "\|"` | CSV |
| `sheetName` | `string` | Excel |
| `columnMapping` | `ColumnMapping` | CSV, Excel |
| `topoObjectId` | `string` | TopoJSON |
| `fitBoundsOnImport` | `boolean` | all (default `true`) |

### ColumnMapping

| Field | Type | Required |
|-------|------|----------|
| `x` | `string` | yes (column header) |
| `y` | `string` | yes |
| `z` | `string` | no |

---

## Entity: ValidationResult

| Field | Type | Required |
|-------|------|----------|
| `valid` | `boolean` | yes |
| `errors` | `ImportIssue[]` | yes |
| `warnings` | `ImportIssue[]` | yes |

### ImportIssue

| Field | Type | Notes |
|-------|------|-------|
| `code` | `ImportErrorCode` | Machine-readable |
| `message` | `string` | i18n key or resolved text |
| `row` | `number` | Tabular rows |
| `featureId` | `string` | Geo features |

### ImportErrorCode (enum)

`EMPTY_FILE`, `CORRUPT_FILE`, `INVALID_JSON`, `INVALID_XML`, `INVALID_GEOMETRY`, `INVALID_CRS`, `ENCODING_ERROR`, `MISSING_COORDINATES`, `UNSUPPORTED_FORMAT`, `FILE_TOO_LARGE`, `CANCELLED`, `UNKNOWN`

---

## Entity: ImporterRegistration

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `label` | `string` | yes |
| `extensions` | `string[]` | yes |
| `mimeTypes` | `string[]` | no |
| `workerUrl` | `string` | yes unless `supported: false` |
| `supported` | `boolean` | yes |
| `priority` | `number` | no (higher wins detection tie) |

---

## Entity: LayerNode (extended)

### LayerType enum (updated)

| Value | Description |
|-------|-------------|
| `basemap` | Unchanged |
| `vector` | GeoJSON-backed features in FeatureStore |
| `raster` | Image/raster source reference |
| `temporary` | Session sketch layer |
| `group` | Container |
| `folder` | **NEW** — organizational folder (no map render) |

### Vector layer metadata (typed `metadata` fields)

| Field | Type | Notes |
|-------|------|-------|
| `source` | `LayerSourceInfo` | File provenance |
| `stats` | `LayerStats` | Counts, bounds |
| `crs` | `CrsInfo` | |
| `style` | `StyleDefinition` | Symbology |
| `geometryType` | `GeometryType` | Dominant type |

### LayerSourceInfo

| Field | Type |
|-------|------|
| `fileName` | `string` |
| `formatId` | `string` |
| `importedAt` | `string` (ISO) |
| `importJobId` | `string` |

### LayerStats

| Field | Type |
|-------|------|
| `featureCount` | `number` |
| `bounds` | `BBox` |
| `attributeFields` | `AttributeField[]` |

### CrsInfo

| Field | Type |
|-------|------|
| `epsg` | `number \| null` |
| `wkt` | `string \| null` |
| `assumed` | `boolean` |

---

## Entity: GeoFeature

Runtime feature record (GeoJSON-compatible).

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `type` | `"Feature"` | yes |
| `geometry` | `GeoJSON.Geometry \| null` | yes |
| `properties` | `Record<string, unknown>` | yes |
| `layerId` | `string` | yes |

---

## Entity: VectorLayerData (runtime FeatureStore)

| Field | Type | Notes |
|-------|------|-------|
| `layerId` | `string` | |
| `chunks` | `GeoFeature[][]` | Default 5000 features/chunk |
| `index` | `Map<string, { chunk: number; offset: number }>` | featureId → location |
| `revision` | `number` | Bumped on edit |

**Not persisted** to localStorage (re-import or future IndexedDB).

---

## Entity: SelectionState (`useSelectionStore`)

| Field | Type | Notes |
|-------|------|-------|
| `activeLayerId` | `string \| null` | |
| `selectedFeatureIds` | `Set<string>` | Serialized as array for devtools |
| `mode` | `"single" \| "multi" \| "box"` | |
| `hoverFeatureId` | `string \| null` | |
| `flashFeatureId` | `string \| null` | Ephemeral highlight |

---

## Entity: StyleDefinition

| Field | Type | Notes |
|-------|------|-------|
| `geometryType` | `GeometryType` | Drives layer type |
| `point` | `PointStyle` | circle / icon |
| `line` | `LineStyle` | |
| `polygon` | `PolygonStyle` | fill + stroke |
| `label` | `LabelStyle` | optional |

### PointStyle

`kind: "circle" | "icon"`, `color`, `opacity`, `radius`, `iconUrl?`

### LineStyle

`color`, `opacity`, `width`

### PolygonStyle

`fillColor`, `fillOpacity`, `strokeColor`, `strokeWidth`

### LabelStyle

`enabled`, `attributeKey`, `fontSize`, `color`

---

## Entity: AttributeTableState (`useAttributeStore`)

| Field | Type |
|-------|------|
| `layerId` | `string` |
| `searchQuery` | `string` |
| `sortColumn` | `string \| null` |
| `sortDirection` | `"asc" \| "desc"` |
| `filters` | `AttributeFilter[]` |
| `pageSize` | `number` (default 100) |
| `scrollOffset` | `number` |

---

## Entity: ImportStore (`useImportStore`)

| Field | Type |
|-------|------|
| `activePreview` | `ImportPreview \| null` |
| `queue` | `ImportJob[]` |
| `isDropTargetActive` | `boolean` |

---

## Relationships (diagram)

```text
ImportJob ──creates──▶ LayerNode (vector)
LayerNode ──references──▶ VectorLayerData (FeatureStore)
LayerNode ──styled by──▶ StyleDefinition
SelectionState ──selects──▶ GeoFeature (by id + layerId)
AttributeTableState ──views──▶ GeoFeature chunks
ImporterRegistration ──handled by──▶ ImportWorker (Web Worker)
```

---

## Future entities (interface only — Phase 3)

- **BinaryFormatImporter**: Shapefile, FileGDB, GeoPackage
- **FeatureCache**: IndexedDB persistence for large layers
- **GeometryRepair**: `repairFeature(geo): GeoJSON.Geometry` stub
