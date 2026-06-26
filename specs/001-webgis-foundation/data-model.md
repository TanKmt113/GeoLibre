# Data Model: WebGIS Foundation Platform (Phase 1)

**Branch**: `001-webgis-foundation` | **Date**: 2026-06-26

## Schema version

- **Current**: `1.0.0`
- **Storage key prefix**: `geolibre-survey:v1:`

---

## Entity: Project

Represents a named work session persisted in localStorage.

| Field | Type | Required | Validation | Notes |
|-------|------|----------|------------|-------|
| `id` | `string` (UUID) | yes | non-empty | Stable identifier |
| `schemaVersion` | `string` | yes | semver `1.0.0` | Migration hook for future |
| `name` | `string` | yes | 1–120 chars | Display name |
| `description` | `string` | no | max 2000 chars | Optional metadata |
| `createdAt` | `string` (ISO 8601) | yes | valid date | |
| `updatedAt` | `string` (ISO 8601) | yes | valid date | Bumped on save |
| `settings` | `ProjectSettings` | yes | — | Project-scoped prefs |
| `layers` | `LayerNode[]` | yes | tree valid | Root-order array |
| `dockLayout` | `DockLayout` | yes | — | Panel arrangement |
| `mapView` | `MapViewState` | yes | bounds valid | Center, zoom, bearing, pitch |

**Relationships**:
- Has many `LayerNode` (tree)
- Has one `ProjectSettings`
- Has one `DockLayout`

**State transitions**:
```
[none] --create--> Draft --save--> Saved
Saved --open--> Active --modify--> Dirty --save--> Saved
Active --close--> [none] (last save retained)
```

---

## Entity: ProjectSettings

| Field | Type | Required | Default | Notes |
|-------|------|----------|---------|-------|
| `coordinateSystemId` | `string` | yes | `"wgs84"` | Placeholder; `"vn2000"` disabled in UI |
| `defaultBasemapId` | `string` | yes | `"openfreemap"` | |
| `autoSave` | `boolean` | yes | `true` | |
| `autoSaveIntervalMs` | `number` | yes | `30000` | 30s debounce |

---

## Entity: LayerNode (discriminated union)

### Common fields (all types)

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `id` | `string` | yes | UUID |
| `type` | `LayerType` | yes | enum |
| `name` | `string` | yes | 1–200 chars |
| `visible` | `boolean` | yes | — |
| `opacity` | `number` | yes | 0.0–1.0 |
| `parentId` | `string \| null` | yes | null = root |
| `order` | `number` | yes | ≥ 0 | Sibling sort key |
| `metadata` | `Record<string, unknown>` | yes | — | Future data binding |

### LayerType enum

| Value | Description |
|-------|-------------|
| `basemap` | Base map layer (max one active visible recommended) |
| `vector` | Vector layer placeholder |
| `raster` | Raster layer placeholder |
| `temporary` | Ephemeral sketch/analysis layer |
| `group` | Container; has `children` |

### LayerGroup extension

| Field | Type | Required |
|-------|------|----------|
| `children` | `string[]` | yes (when type=`group`) | Ordered child layer ids |

**Tree rules**:
- No cycles in parent references
- `group.children` must reference existing layer ids
- Deleting a group: default policy = ungroup children to parent (configurable via command)
- Max depth: 10 levels (guard against runaway nesting)

---

## Entity: MapViewState

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `center` | `[lng, lat]` | yes | lng ∈ [-180,180], lat ∈ [-90,90] |
| `zoom` | `number` | yes | 0–24 |
| `bearing` | `number` | yes | degrees |
| `pitch` | `number` | yes | 0–85 for 2D default 0 |

---

## Entity: DockLayout

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `leftSidebar` | `PanelState` | yes | Layer panel |
| `rightPanel` | `PanelState` | yes | Property/inspector |
| `bottomBar` | `PanelState` | yes | Status bar (usually not collapsible) |
| `toolbar` | `PanelState` | yes | Top toolbar |
| `floatingPanels` | `FloatingPanelState[]` | yes | Optional overlays |

### PanelState

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `collapsed` | `boolean` | yes | — |
| `sizePx` | `number` | yes | ≥ minSizePx |
| `minSizePx` | `number` | yes | default 200 |
| `dockZone` | `DockZone` | yes | enum |

### DockZone enum

`left` | `right` | `top` | `bottom` | `floating`

---

## Entity: AppSettings (global, not per-project)

Persisted separately from projects.

| Field | Type | Required | Default |
|-------|------|----------|---------|
| `theme` | `"light" \| "dark" \| "system"` | yes | `"system"` |
| `language` | `"vi" \| "en"` | yes | `"vi"` |
| `performance.showFps` | `boolean` | yes | `false` |
| `performance.enableDiagnostics` | `boolean` | yes | `false` |
| `logging.debug` | `boolean` | yes | `false` |
| `logging.worker` | `boolean` | yes | `true` |
| `logging.gis` | `boolean` | yes | `true` |
| `logging.performance` | `boolean` | yes | `false` |
| `map.defaultCenter` | `[lng, lat]` | yes | Vietnam centroid |
| `map.defaultZoom` | `number` | yes | `6` |

---

## Entity: Command (runtime, not persisted)

| Field | Type | Notes |
|-------|------|-------|
| `id` | `string` | Unique command instance id |
| `type` | `string` | e.g. `layer.delete` |
| `label` | `string` | Undo menu label |
| `timestamp` | `number` | `Date.now()` |
| `payload` | `unknown` | Command-specific |
| `inverse` | `unknown` | State snapshot for undo |

**Stacks**:
- `undoStack`: `Command[]` (max 100 entries, drop oldest)
- `redoStack`: `Command[]` (cleared on new execute)

---

## Entity: SurveyEvent (runtime)

Discriminated union on `type`:

| Event type | Payload fields |
|------------|----------------|
| `layer.added` | `layerId`, `layerType` |
| `layer.removed` | `layerId` |
| `layer.updated` | `layerId`, `patch` |
| `map.moved` | `mapView` |
| `project.saved` | `projectId` |
| `project.opened` | `projectId` |
| `file.imported` | `fileName`, `mimeType` (stub Phase 1) |
| `worker.started` | `jobId`, `workerType` |
| `worker.progress` | `jobId`, `percent`, `stage` |
| `worker.finished` | `jobId`, `result \| error` |
| `coordinate.converted` | stub — not emitted Phase 1 |

---

## Entity: WorkerJob

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `id` | `string` | yes | UUID |
| `type` | `WorkerType` | yes | `coordinate` \| `duckdb` \| `cad` \| `lidar` \| `raster` |
| `status` | `JobStatus` | yes | see below |
| `progress` | `number` | yes | 0–100 |
| `stage` | `string` | no | Human-readable stage |
| `createdAt` | `number` | yes | epoch ms |
| `completedAt` | `number` | no | epoch ms |
| `error` | `string` | no | Set on failure |

### JobStatus

`queued` → `running` → `completed` | `failed` | `cancelled`

---

## Entity: PluginRegistration (runtime)

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `name` | `string` | yes |
| `version` | `string` | yes |
| `contributions` | `PluginContributions` | yes |

### PluginContributions

| Contribution | Cardinality |
|--------------|-------------|
| `modules` | 0..n |
| `tools` | 0..n |
| `layerTypes` | 0..n |
| `sidebarPanels` | 0..n |
| `toolbarButtons` | 0..n |
| `contextMenuItems` | 0..n |
| `commands` | 0..n |

---

## Entity: Notification

| Field | Type | Required |
|-------|------|----------|
| `id` | `string` | yes |
| `kind` | `"toast" \| "progress"` | yes |
| `variant` | `"info" \| "success" \| "warning" \| "error"` | yes |
| `message` | `string` | yes |
| `progress` | `number` | no | 0–100 for progress kind |
| `dismissible` | `boolean` | yes |
| `durationMs` | `number` | no | toast auto-dismiss |

---

## Persistence layout (localStorage)

| Key | Content |
|-----|---------|
| `geolibre-survey:v1:settings` | `AppSettings` JSON |
| `geolibre-survey:v1:projects:index` | `{ id, name, updatedAt }[]` |
| `geolibre-survey:v1:project:{id}` | Full `Project` JSON |

**Quota exceeded**: throw `StorageQuotaError` with user-facing message (FR edge case).

---

## Validation summary

| Rule | Enforcement point |
|------|-------------------|
| Layer tree acyclic | `LayerService` on reorder/group |
| Opacity 0–1 | Zustand setter + UI slider clamp |
| Project name non-empty | Create project form |
| Schema version match | `ProjectRepository.load()` migration or error |
| Undo stack limit 100 | `CommandBus.execute()` |
