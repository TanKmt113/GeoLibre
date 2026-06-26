# Data Model: CAD, COGO & Survey Professional Suite (Phase 4)

**Branch**: `004-cad-cogo-survey` | **Date**: 2026-06-26  
**Extends**: `specs/003-geospatial-processing-engine/data-model.md`

## Schema version

- **Previous**: `1.2.0` (Phase 3)
- **Current**: `1.3.0`
- **Storage key prefix**: unchanged `geolibre-survey:v1:` (version inside JSON)

---

## Migration 1.2.0 → 1.3.0

| Change | Action |
|--------|--------|
| `LayerMetadata` | Add optional `cadMetadata?: CadLayerMetadata` |
| `ProjectSettings` | Add `snapConfig`, `defaultPrintDpi`, `measurementPersist` (default false) |
| `WorkerType` | Add `cad`, `cogo`, `topology` |
| New collections | `cadLayerStates[]`, `cogoJobSummaries[]` (last 20), `printLayouts[]`, `symbolDefinitions[]`, `projectTemplates[]` |
| `processingJobSummaries` | Extend `jobType` with `cad-import`, `topology`, `report` |
| FeatureStore | Add optional `cadEntityId`, `blockRef` on features from CAD import |

---

## Entity: CadDrawingImport

Represents an in-flight or completed DXF/DWG import job.

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `id` | `string` | yes | UUID |
| `sourcePath` | `string` | no | Original filename |
| `format` | `"dxf" \| "dwg"` | yes | |
| `dxfVersion` | `string` | no | R12, AC1015, etc. |
| `adapterId` | `string` | no | DWG adapter used |
| `status` | `JobStatus` | yes | |
| `entityCount` | `number` | no | ≥ 0 |
| `layerCount` | `number` | no | ≥ 0 |
| `warnings` | `ImportWarning[]` | no | Unsupported entities |
| `progress` | `number` | no | 0–100 |
| `cancelled` | `boolean` | no | |

### ImportWarning

| Field | Type | Required |
|-------|------|----------|
| `code` | `string` | yes |
| `entityType` | `string` | no |
| `message` | `string` | yes |

---

## Entity: CadLayerMetadata

CAD-specific layer properties (extends GIS `LayerMetadata`).

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `cadLayerName` | `string` | yes | Original DXF layer name |
| `color` | `number` | no | ACI or true color |
| `linetype` | `string` | no | e.g. CONTINUOUS |
| `lineweight` | `number` | no | mm × 100 |
| `transparency` | `number` | no | 0–100 |
| `frozen` | `boolean` | yes | default false |
| `locked` | `boolean` | yes | default false |
| `plot` | `boolean` | yes | default true |
| `sourceDrawingId` | `string` | no | FK CadDrawingImport |

---

## Entity: CadEntityMetadata

Per-feature CAD provenance (stored in feature properties or sidecar).

| Field | Type | Required |
|-------|------|----------|
| `entityType` | `string` | yes | LINE, LWPOLYLINE, INSERT, … |
| `handle` | `string` | no | DXF handle |
| `blockName` | `string` | no | INSERT only |
| `scale` | `[number, number, number]` | no |
| `rotation` | `number` | no | radians |
| `text` | `string` | no | TEXT/MTEXT content |
| `dimensionStyle` | `string` | no |

---

## Entity: CogoJob

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `id` | `string` | yes | UUID |
| `operation` | `CogoOp` | yes | see cogo-engine contract |
| `input` | `Record<string, unknown>` | yes | Validated per op |
| `status` | `JobStatus` | yes | |
| `result` | `CogoResult` | no | |
| `error` | `CogoError` | no | |
| `createdAt` | `number` | yes | epoch ms |
| `appliedFeatureIds` | `string[]` | no | Map features created |

### CogoError

| Field | Type | Required |
|-------|------|----------|
| `code` | `string` | yes |
| `message` | `string` | yes |
| `field` | `string` | no |

---

## Entity: SurveyMeasurement

Session measurement record (optional persist when `measurementPersist` true).

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `type` | `MeasureType` | yes |
| `value` | `number \| Record<string, number>` | yes |
| `units` | `string` | yes |
| `geometry` | `GeoJSON.Geometry` | no |
| `crs` | `string` | yes |
| `timestamp` | `number` | yes |
| `layerId` | `string` | no |

`MeasureType`: `distance` | `area` | `perimeter` | `bearing` | `azimuth` | `slope` | `elevation` | `coordinate` | `profile` | `crossSection`

---

## Entity: ParcelEditOperation

Command-bus payload for parcel workflows.

| Field | Type | Required |
|-------|------|----------|
| `operation` | `"split" \| "merge" \| "adjust" \| "vertex-add" \| "vertex-delete" \| "vertex-move"` | yes |
| `targetFeatureIds` | `string[]` | yes |
| `cutLine` | `GeoJSON.LineString` | no | split |
| `snapContext` | `SnapHit` | no |
| `topologyReport` | `TopologyValidationReport` | no |

**State transitions**: `draft` → `topology-check` → `committed` | `rejected`

---

## Entity: TopologyOperationJob

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `operation` | `TopologyOp` | yes |
| `inputFeatureIds` | `string[]` | yes |
| `parameters` | `Record<string, unknown>` | no |
| `status` | `JobStatus` | yes |
| `outputFeatureIds` | `string[]` | no |
| `validation` | `TopologyValidationReport` | no |

`TopologyOp`: `union` | `difference` | `buffer` | `intersection` | `split` | `merge` | `validate` | `repair`

---

## Entity: SnapConfiguration

Project-level snap settings (`ProjectSettings.snapConfig`).

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `enabled` | `boolean` | yes | true |
| `toleranceM` | `number` | yes | 0.5 |
| `modes` | `SnapMode[]` | yes | all on |
| `gridSpacingM` | `number` | no | 10 |
| `angleIncrement` | `number` | no | 15° |
| `showGuides` | `boolean` | yes | true |

`SnapMode`: `vertex` | `edge` | `midpoint` | `endpoint` | `intersection` | `grid` | `angle` | `distance`

---

## Entity: EditCommand

Extends Phase 1 command bus for CAD edits.

| Field | Type | Required |
|-------|------|----------|
| `tool` | `EditTool` | yes |
| `selectionIds` | `string[]` | yes |
| `parameters` | `Record<string, unknown>` | no |
| `snapHit` | `SnapHit` | no |

`EditTool`: `move` | `rotate` | `scale` | `mirror` | `offset` | `trim` | `extend` | `fillet` | `chamfer` | `explode` | `join` | `copy` | `paste` | `delete` | `create`

---

## Entity: LabelRule

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `layerId` | `string` | yes |
| `expression` | `string` | yes | Attribute template |
| `minScale` | `number` | no |
| `maxScale` | `number` | no |
| `priority` | `number` | yes | Higher wins collision |
| `rotation` | `number \| "field"` | no |
| `halo` | `boolean` | yes |
| `placement` | `"point" \| "line" \| "polygon"` | yes |

---

## Entity: SurveySymbol

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `name` | `string` | yes |
| `category` | `string` | yes |
| `svgPath` | `string` | no | Built-in |
| `pluginId` | `string` | no | External |
| `defaultSizeM` | `number` | yes |
| `anchor` | `[number, number]` | yes | 0–1 normalized |

---

## Entity: ProjectTemplate

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `name` | `string` | yes |
| `category` | `"survey" \| "cadastre" \| "planning" \| "engineering" \| "construction" \| "custom"` | yes |
| `crs` | `string` | yes |
| `layers` | `TemplateLayerDef[]` | yes |
| `styles` | `Record<string, unknown>` | no |
| `builtin` | `boolean` | yes |

---

## Entity: LayerStateSnapshot

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `name` | `string` | yes |
| `createdAt` | `number` | yes |
| `layers` | `LayerStateEntry[]` | yes |

### LayerStateEntry

| Field | Type | Required |
|-------|------|----------|
| `layerId` | `string` | yes |
| `visible` | `boolean` | yes |
| `frozen` | `boolean` | yes |
| `locked` | `boolean` | yes |
| `color` | `number` | no |
| `linetype` | `string` | no |
| `opacity` | `number` | no |

---

## Entity: PrintLayout

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `name` | `string` | yes |
| `pageSize` | `PageSize` | yes |
| `dpi` | `number` | yes | default 300 |
| `mapFrame` | `MapFrameSpec` | yes |
| `elements` | `LayoutElement[]` | yes |
| `crsDisplay` | `string` | yes |

`PageSize`: preset `A4`…`A0` or `{ widthMm, heightMm }`

---

## Entity: SurveyReport

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `type` | `ReportType` | yes |
| `sourceLayerIds` | `string[]` | no |
| `cogoJobId` | `string` | no |
| `generatedAt` | `number` | yes |
| `format` | `"pdf" \| "xlsx" \| "csv"` | yes |
| `status` | `JobStatus` | yes |

`ReportType`: `coordinate` | `bearing` | `area` | `traverse` | `parcel` | `consolidated`

---

## Entity: DwgAdapterRegistration

Runtime registry entry (not persisted in project; app config / plugin manifest).

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `label` | `string` | yes |
| `capabilities` | `DwgCapabilities` | yes |
| `pluginId` | `string` | no |
| `configured` | `boolean` | yes |

---

## Entity: PointCloudLayerStub / RasterServiceStub

Interface-only placeholders (Phase 5).

| Field | Type | Required |
|-------|------|----------|
| `status` | `"stub"` | yes |
| `supportedFormats` | `string[]` | yes |
| `message` | `string` | yes |

---

## Relationships

```text
CadDrawingImport 1──* Layer (via cadMetadata)
Layer 1──* GeoFeature (cadEntityId optional)
CogoJob *──* GeoFeature (appliedFeatureIds)
ParcelEditOperation *──1 Layer
TopologyOperationJob *──* GeoFeature
PrintLayout *──1 Project
SurveyReport *──* Layer | CogoJob
LabelRule *──1 Layer
SurveySymbol *──* GeoFeature (placed instances)
LayerStateSnapshot *──* Layer
DwgAdapterRegistration (app-level, not project FK)
```

---

## Validation rules (summary)

| Rule | Enforcement |
|------|-------------|
| COGO negative distance | Reject with `COGO_INVALID_INPUT` |
| Parcel split without valid cut line | Reject before topology |
| Topology overlap on commit | Block commit; show report |
| Locked/frozen layer edit | Block with `LAYER_LOCKED` |
| DXF unit mismatch | Block display until user confirms |
| VN-2000 zone out of range | Warn on COGO/measure display |
| Report empty layer | Reject with `REPORT_NO_DATA` |
