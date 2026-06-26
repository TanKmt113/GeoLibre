---
description: "Task list for Data Import & Layer Engine (Phase 2)"
---

# Tasks: Data Import & Layer Engine (Phase 2)

**Input**: Design documents from `/specs/002-data-import-layer/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not explicitly requested in spec — unit and e2e tasks deferred to Polish phase.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label ([US1]–[US8])
- Every task includes an exact file path

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold `@survey/import`, dependencies, sample data, workspace wiring

- [x] T001 Create `packages/survey-import/package.json` with workspace name `@survey/import` and exports `./src/index.ts`
- [x] T002 [P] Create `packages/survey-import/tsconfig.json` extending root TypeScript config
- [x] T003 [P] Add import dependencies to root `package.json` workspaces: `papaparse`, `xlsx`, `topojson-client`, `@tmcw/togeojson`, `@turf/bbox`, `@tanstack/react-virtual` and their `@types/*` where needed
- [x] T004 Add `@survey/import` alias to `apps/geolibre-survey/vite.config.ts` resolve.alias
- [x] T005 [P] Create `sample-data/survey/points.geojson` with 20 point features and attributes
- [x] T006 [P] Create `sample-data/survey/lines.geojson` with 10 line features
- [x] T007 [P] Create `sample-data/survey/polygons.geojson` with 5 polygon features
- [x] T008 [P] Create `sample-data/survey/stations.csv` UTF-8 comma-delimited with X/Y/name columns
- [x] T009 [P] Create `sample-data/survey/stations-ansi.csv` Windows-1252 encoded variant
- [x] T010 [P] Create `sample-data/survey/coordinates.xlsx` with two sheets and coordinate columns
- [x] T011 [P] Create `sample-data/survey/track.gpx` with track points
- [x] T012 [P] Create `sample-data/survey/boundary.kml` with polygon placemark
- [x] T013 [P] Create `sample-data/survey/regions.topojson` with one topology object
- [x] T014 [P] Create `sample-data/survey/invalid/empty.geojson`, `sample-data/survey/invalid/corrupt.json`, `sample-data/survey/invalid/bad-encoding.csv`
- [x] T015 Bump `PROJECT_SCHEMA_VERSION` to `1.1.0` in `packages/survey-core/src/types/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Import types, stores, worker protocol, registry, geo utils — MUST complete before user stories

**⚠️ CRITICAL**: No user story work until this phase is complete

- [x] T016 Define import domain types (`ImportJob`, `ImportPreview`, `ImportUserOptions`, `ValidationResult`, `ImportErrorCode`, `BBox`, `CrsInfo`) in `packages/survey-import/src/types.ts`
- [x] T017 [P] Define `GeoFeature`, `GeometryType`, `VectorLayerData` types in `packages/survey-core/src/types/features.ts`
- [x] T018 [P] Define `LayerSourceInfo`, `LayerStats`, `StyleDefinition` types in `packages/survey-core/src/layer/layer-metadata.ts`
- [x] T019 Add `folder` to `LayerType` union in `packages/survey-core/src/types/index.ts`
- [x] T020 Extend `SurveyEventMap` with `import.*` events in `packages/survey-core/src/events/types.ts`
- [x] T021 Extend `WorkerType` with `import` and add `formatId` to `WorkerJob` in `packages/survey-core/src/types/index.ts`
- [x] T022 Implement `useImportStore` in `packages/survey-core/src/store/import-store.ts`
- [x] T023 [P] Implement chunked `useFeatureStore` in `packages/survey-core/src/store/feature-store.ts`
- [x] T024 [P] Implement `useSelectionStore` in `packages/survey-core/src/store/selection-store.ts`
- [x] T025 [P] Implement `useAttributeStore` in `packages/survey-core/src/store/attribute-store.ts`
- [x] T026 Export new stores and types from `packages/survey-core/src/index.ts`
- [x] T027 Implement schema `1.0.0` → `1.1.0` migration in `packages/survey-core/src/project/project-serializer.ts`
- [x] T028 Implement `ImporterRegistry` per contract in `packages/survey-import/src/importer-registry.ts`
- [x] T029 [P] Implement `FileDetector` in `packages/survey-import/src/file-detector.ts`
- [x] T030 [P] Register built-in importers (supported + stub) in `packages/survey-import/src/builtins.ts`
- [x] T031 Implement `ImportPipeline` stage generator in `packages/survey-import/src/import-pipeline.ts`
- [x] T032 Define import worker message types in `packages/survey-workers/src/import-protocol.ts`
- [x] T033 Extend `WorkerManager` with `registerImportWorker` and import job routing in `packages/survey-workers/src/worker-manager.ts`
- [x] T034 Export import protocol from `packages/survey-workers/src/index.ts`
- [x] T035 [P] Implement `calculateBounds` in `packages/survey-import/src/geo/bounds.ts`
- [x] T036 [P] Implement `countFeatures` and `detectGeometryType` in `packages/survey-import/src/geo/geometry-type.ts`
- [x] T037 [P] Implement `validateFeatureCollection` in `packages/survey-import/src/geo/validate.ts`
- [x] T038 [P] Stub `GeometryRepair` interface in `packages/survey-import/src/geo/repair.ts`
- [x] T039 [P] Stub `BinaryFormatImporter` interfaces in `packages/survey-import/src/interfaces/binary-formats.ts`
- [x] T040 Implement `StyleResolver` and default palette in `packages/survey-import/src/styles/style-resolver.ts` and `packages/survey-import/src/styles/palette.ts`
- [x] T041 [P] Implement `toMapLibreLayers` helper in `packages/survey-map/src/style/maplibre-style.ts`
- [x] T042 Implement `LayerBuilder.fromGeoJSON` in `packages/survey-import/src/layer-builder.ts`
- [x] T043 Export public API from `packages/survey-import/src/index.ts`
- [x] T044 Wire `ImportManager` skeleton (deps only, no UI) in `packages/survey-import/src/import-manager.ts`
- [x] T045 Register `ImportManager` and import stores in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: Foundation ready — user story implementation can begin

---

## Phase 3: User Story 1 — Import GIS Files via Drag-and-Drop or File Picker (Priority: P1) 🎯 MVP

**Goal**: Drop/pick GeoJSON, TopoJSON, KML, GPX; preview; confirm; create layer; render on map without UI freeze

**Independent Test**: Drop `sample-data/survey/points.geojson` on map → preview → confirm → layer visible with fit bounds; UI stays responsive

### Implementation for User Story 1

- [x] T046 [P] [US1] Implement `geojson.worker.ts` preview/parse handlers in `apps/geolibre-survey/src/workers/import/geojson.worker.ts`
- [x] T047 [P] [US1] Implement `topojson.worker.ts` using topojson-client in `apps/geolibre-survey/src/workers/import/topojson.worker.ts`
- [x] T048 [P] [US1] Implement `kml.worker.ts` using @tmcw/togeojson in `apps/geolibre-survey/src/workers/import/kml.worker.ts`
- [x] T049 [P] [US1] Implement `gpx.worker.ts` using @tmcw/togeojson in `apps/geolibre-survey/src/workers/import/gpx.worker.ts`
- [x] T050 [US1] Complete `ImportManager.enqueueFiles` and worker dispatch in `packages/survey-import/src/import-manager.ts`
- [x] T051 [US1] Implement `ImportManager.confirmImport` layer creation flow in `packages/survey-import/src/import-manager.ts`
- [x] T052 [US1] Register import workers in `apps/geolibre-survey/src/core/providers.tsx`
- [x] T053 [P] [US1] Create `use-import.ts` hook wrapping ImportManager in `apps/geolibre-survey/src/modules/import/use-import.ts`
- [x] T054 [P] [US1] Create map drop overlay `drop-zone.tsx` in `apps/geolibre-survey/src/modules/import/drop-zone.tsx`
- [x] T055 [US1] Create `import-preview-dialog.tsx` with metadata, validation, mini-map preview in `apps/geolibre-survey/src/modules/import/import-preview-dialog.tsx`
- [x] T056 [US1] Add hidden multi-file `<input type="file">` trigger in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`
- [x] T057 [US1] Mount `DropZone` on `MapCanvas` in `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [x] T058 [US1] Implement `LayerSyncController` core sync in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T059 [US1] Wire `LayerSyncController` into `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [x] T060 [US1] Publish `import.completed` and fit bounds on layer add in `packages/survey-import/src/import-manager.ts`
- [x] T061 [US1] Add `createImportLayerCommand` in `packages/survey-core/src/commands/layer-commands.ts`

**Checkpoint**: User Story 1 independently testable — GIS file import end-to-end

---

## Phase 4: User Story 2 — Import Tabular Data with Coordinate Mapping (Priority: P1)

**Goal**: CSV/Excel with delimiter, encoding, sheet pick, column mapping → point layer

**Independent Test**: Import `stations.csv` and `coordinates.xlsx` with column mapping; points appear at correct locations

### Implementation for User Story 2

- [x] T062 [P] [US2] Implement `csv.worker.ts` with papaparse streaming in `apps/geolibre-survey/src/workers/import/csv.worker.ts`
- [x] T063 [P] [US2] Implement `excel.worker.ts` with xlsx sheet parsing in `apps/geolibre-survey/src/workers/import/excel.worker.ts`
- [x] T064 [P] [US2] Create `csv-options-panel.tsx` (delimiter, encoding) in `apps/geolibre-survey/src/modules/import/csv-options-panel.tsx`
- [x] T065 [P] [US2] Create `excel-sheet-panel.tsx` (sheet + column mapping) in `apps/geolibre-survey/src/modules/import/excel-sheet-panel.tsx`
- [x] T066 [US2] Integrate tabular options into `import-preview-dialog.tsx` in `apps/geolibre-survey/src/modules/import/import-preview-dialog.tsx`
- [x] T067 [US2] Add row-level validation reporting for invalid coordinates in `packages/survey-import/src/import-pipeline.ts`
- [x] T068 [US2] Convert mapped tabular rows to point `GeoFeature[]` in `packages/survey-import/src/layer-builder.ts`

**Checkpoint**: User Story 2 independently testable — tabular import works

---

## Phase 5: User Story 3 — Manage Layers with Full GIS Operations (Priority: P1)

**Goal**: Vector layers with metadata, folder, zoom-to-layer, stats, rename/remove/reorder with real data

**Independent Test**: Import multiple files, group in folder, zoom to layer, verify metadata panel counts and bounds

### Implementation for User Story 3

- [x] T069 [P] [US3] Create `layer-metadata-panel.tsx` showing bounds, CRS, feature count in `apps/geolibre-survey/src/modules/layer/layer-metadata-panel.tsx`
- [x] T070 [US3] Extend `property-panel.tsx` to show `LayerMetadataPanel` for selected layer in `apps/geolibre-survey/src/modules/layout/property-panel.tsx`
- [x] T071 [US3] Add "Zoom to Layer" context action in `apps/geolibre-survey/src/modules/layer/layer-panel.tsx`
- [x] T072 [US3] Implement `zoomToLayer` via `LayerSyncController.fitBounds` in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T073 [US3] Add `createZoomToLayerCommand` with undo restore mapView in `packages/survey-core/src/commands/layer-commands.ts`
- [x] T074 [US3] Support `folder` layer type in layer tree UI in `apps/geolibre-survey/src/modules/layer/layer-panel.tsx`
- [x] T075 [US3] Populate `LayerStats` on import in `packages/survey-import/src/layer-builder.ts`
- [x] T076 [US3] Persist layer `source` and `stats` in project serializer in `packages/survey-core/src/project/project-serializer.ts`
- [x] T077 [US3] Show source file name and import date in `layer-metadata-panel.tsx`
- [x] T078 [US3] Debounce `LayerSyncController.sync` on layer visibility/opacity changes in `packages/survey-map/src/layer-sync-controller.ts`

**Checkpoint**: User Story 3 independently testable — full layer operations

---

## Phase 6: User Story 4 — Explore Attributes in a Data Table (Priority: P2)

**Goal**: Virtual-scroll attribute table with search, sort, filter, pagination, selection sync, mock edit

**Independent Test**: Open table for `points.geojson` layer (1000+ features); search and select row highlights map feature

### Implementation for User Story 4

- [x] T079 [P] [US4] Create `attribute-table.tsx` with @tanstack/react-virtual in `apps/geolibre-survey/src/modules/attribute/attribute-table.tsx`
- [x] T080 [P] [US4] Create `attribute-toolbar.tsx` (search, sort, filter controls) in `apps/geolibre-survey/src/modules/attribute/attribute-toolbar.tsx`
- [x] T081 [US4] Add "Open Attribute Table" action on layer row in `apps/geolibre-survey/src/modules/layer/layer-panel.tsx`
- [x] T082 [US4] Implement client-side search/sort/filter over active chunk in `apps/geolibre-survey/src/modules/attribute/attribute-table.tsx`
- [x] T083 [US4] Sync table row selection to `useSelectionStore` in `apps/geolibre-survey/src/modules/attribute/attribute-table.tsx`
- [x] T084 [US4] Implement mock in-cell edit updating `useFeatureStore` in `apps/geolibre-survey/src/modules/attribute/attribute-table.tsx`
- [x] T085 [US4] Add floating/bottom attribute table panel host in `apps/geolibre-survey/src/modules/layout/gis-layout.tsx`
- [x] T086 [US4] Implement `getFeaturePage` chunk window helper in `packages/survey-core/src/store/feature-store.ts`

**Checkpoint**: User Story 4 independently testable — attribute table functional

---

## Phase 7: User Story 5 — Interact with Map Features (Priority: P2)

**Goal**: Click/hover popup, tooltip, multi-select, box select, fit selection, feature flash

**Independent Test**: Click feature → popup; box-select → multiple highlighted; fit-to-selection zooms map

### Implementation for User Story 5

- [x] T087 [P] [US5] Implement `feature-query.ts` using `queryRenderedFeatures` in `packages/survey-map/src/interaction/feature-query.ts`
- [x] T088 [P] [US5] Implement `box-select.ts` rectangle handler in `packages/survey-map/src/interaction/box-select.ts`
- [x] T089 [P] [US5] Implement `flash-feature.ts` timed feature-state pulse in `packages/survey-map/src/interaction/flash-feature.ts`
- [x] T090 [US5] Export interaction helpers from `packages/survey-map/src/index.ts`
- [x] T091 [P] [US5] Create `feature-popup.tsx` in `apps/geolibre-survey/src/modules/map/feature-popup.tsx`
- [x] T092 [P] [US5] Create `feature-tooltip.tsx` in `apps/geolibre-survey/src/modules/map/feature-tooltip.tsx`
- [x] T093 [US5] Wire click/hover handlers in `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [x] T094 [US5] Create `selection-toolbar.tsx` with multi/box select modes in `apps/geolibre-survey/src/modules/selection/selection-toolbar.tsx`
- [x] T095 [US5] Mount selection toolbar in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`
- [x] T096 [US5] Apply feature-state highlight for selected/hover in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T097 [US5] Implement fit-to-selection bounds in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T098 [US5] Trigger flash from attribute table row focus in `apps/geolibre-survey/src/modules/attribute/attribute-table.tsx`

**Checkpoint**: User Story 5 independently testable — map feature interaction complete

---

## Phase 8: User Story 6 — Track Import Progress and Recover from Errors (Priority: P2)

**Goal**: Progress notifications, success/error toasts, cancel, retry, graceful error messages

**Independent Test**: Import invalid files → specific errors; cancel mid-import → no orphan layer; retry works

### Implementation for User Story 6

- [x] T099 [US6] Map import jobs to task queue UI in `apps/geolibre-survey/src/modules/notifications/task-queue-panel.tsx`
- [x] T100 [US6] Implement `ImportManager.cancelJob` with worker cancel message in `packages/survey-import/src/import-manager.ts`
- [x] T101 [US6] Implement `ImportManager.retryJob` in `packages/survey-import/src/import-manager.ts`
- [x] T102 [US6] Add cancel/retry buttons to import job rows in `apps/geolibre-survey/src/modules/notifications/task-queue-panel.tsx`
- [x] T103 [US6] Publish toast on `import.completed` / `import.failed` in `apps/geolibre-survey/src/modules/import/use-import.ts`
- [x] T104 [P] [US6] Add i18n keys `import.errors.*` in `apps/geolibre-survey/src/i18n/locales/en.json`
- [x] T105 [P] [US6] Add Vietnamese `import.errors.*` keys in `apps/geolibre-survey/src/i18n/locales/vi.json`
- [x] T106 [US6] Map `ImportErrorCode` to user messages in `packages/survey-import/src/import-manager.ts`
- [x] T107 [US6] Implement progressive chunk cancel checks in `apps/geolibre-survey/src/workers/import/geojson.worker.ts`

**Checkpoint**: User Story 6 independently testable — resilient import UX

---

## Phase 9: User Story 7 — Extend Import via Plugins (Priority: P3)

**Goal**: `registerImporter()` on PluginContext; reference hello-import plugin

**Independent Test**: Load hello-import plugin; drop `.hgt` mock file through same preview flow

### Implementation for User Story 7

- [x] T108 [US7] Add `registerImporter` to `PluginContext` in `packages/survey-plugins/src/types.ts`
- [x] T109 [US7] Merge plugin importers in `PluginRegistry` and expose to `ImporterRegistry` in `packages/survey-plugins/src/plugin-registry.ts`
- [x] T110 [US7] Connect plugin importers to `ImportManager` in `packages/survey-import/src/import-manager.ts`
- [x] T111 [P] [US7] Create reference plugin `hello-import` in `apps/geolibre-survey/src/plugins/hello-import/index.ts`
- [x] T112 [P] [US7] Create mock worker `hello-import.worker.ts` in `apps/geolibre-survey/src/plugins/hello-import/hello-import.worker.ts`
- [x] T113 [US7] Register `hello-import` plugin in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: User Story 7 independently testable — plugin importer path works

---

## Phase 10: User Story 8 — Apply Automatic and Configurable Layer Styles (Priority: P3)

**Goal**: Default styles on import; basic style editing in property panel

**Independent Test**: Import mixed geometry layers → distinct colors; change stroke width updates map

### Implementation for User Story 8

- [x] T114 [US8] Apply `StyleResolver.createDefault` on every import in `packages/survey-import/src/layer-builder.ts`
- [x] T115 [US8] Re-sync map layers when style patch applied in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T116 [P] [US8] Create `layer-style-panel.tsx` basic editors (color, opacity, width, radius) in `apps/geolibre-survey/src/modules/layer/layer-style-panel.tsx`
- [x] T117 [US8] Embed `LayerStylePanel` in `apps/geolibre-survey/src/modules/layout/property-panel.tsx`
- [x] T118 [US8] Add `createPatchLayerStyleCommand` with undo in `packages/survey-core/src/commands/layer-commands.ts`
- [x] T119 [US8] Support optional point label from first string attribute in `packages/survey-import/src/styles/style-resolver.ts`
- [x] T120 [US8] Persist `metadata.style` in project serializer in `packages/survey-core/src/project/project-serializer.ts`

**Checkpoint**: User Story 8 independently testable — style system operational

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Tests, e2e, CI, docs, performance guards

- [x] T121 [P] Unit test `FileDetector` in `tests/survey/import/file-detector.test.ts`
- [x] T122 [P] Unit test `ImporterRegistry` in `tests/survey/import/importer-registry.test.ts`
- [x] T123 [P] Unit test `ImportManager` enqueue/confirm in `tests/survey/import/import-manager.test.ts`
- [x] T124 [P] Unit test `calculateBounds` in `tests/survey/geo/bounds.test.ts`
- [x] T125 [P] Unit test `validateFeatureCollection` in `tests/survey/geo/validate.test.ts`
- [x] T126 E2E import GeoJSON + CSV smoke in `e2e/survey/import.spec.ts`
- [x] T127 E2E plugin importer button/path in `e2e/survey/import-plugin.spec.ts`
- [x] T128 Add Phase 2 jobs to root `npm run ci` in `package.json` (ensure `test:survey` covers new tests)
- [x] T129 [P] Add `import.*`, `attribute.*`, `layer.metadata` i18n keys to `apps/geolibre-survey/src/i18n/locales/en.json`
- [x] T130 [P] Add Vietnamese translations in `apps/geolibre-survey/src/i18n/locales/vi.json`
- [x] T131 Add `data-testid` attributes for import preview and attribute table in `apps/geolibre-survey/src/modules/import/import-preview-dialog.tsx` and `attribute-table.tsx`
- [x] T132 Implement chunked read for files &gt; 8 MB in `packages/survey-import/src/import-manager.ts`
- [x] T133 Add dev guard throwing if parse runs on main thread in `packages/survey-import/src/import-pipeline.ts`
- [x] T134 Validate `specs/002-data-import-layer/quickstart.md` steps and update if paths drift

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **blocks all user stories**
- **User Stories (Phase 3–10)**: Depend on Foundational completion
- **Polish (Phase 11)**: Depends on desired user stories being complete

### User Story Dependencies

| Story | Priority | Depends on | Independent test |
|-------|----------|------------|------------------|
| US1 | P1 | Foundational | Drop GeoJSON → layer on map |
| US2 | P1 | US1 (preview dialog) | CSV/Excel point import |
| US3 | P1 | US1 (real layers) | Metadata + zoom-to-layer |
| US4 | P2 | US1, US5 (selection highlight optional) | Attribute table alone works with US1 only |
| US5 | P2 | US1, US3 | Click/box select on imported layer |
| US6 | P2 | US1 | Cancel/retry import jobs |
| US7 | P3 | Foundational | Plugin mock importer |
| US8 | P3 | US1, US3 | Style defaults + edit |

**Recommended order**: Setup → Foundational → US1 → US2 + US3 (parallel) → US6 → US5 → US4 → US8 → US7 → Polish

### Parallel Opportunities

- **Phase 1**: T002–T014 all [P] after T001
- **Phase 2**: T017–T019, T023–T025, T029–T030, T035–T039, T041 in parallel after T016
- **US1**: T046–T049 workers in parallel; T053–T054 in parallel
- **US2**: T062–T065 in parallel
- **US5**: T087–T089, T091–T092 in parallel
- **Polish**: T121–T125, T129–T130 in parallel

### Parallel Example: User Story 1

```bash
# Workers in parallel:
T046 geojson.worker.ts
T047 topojson.worker.ts
T048 kml.worker.ts
T049 gpx.worker.ts

# UI shell in parallel after T050:
T053 use-import.ts
T054 drop-zone.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup  
2. Complete Phase 2: Foundational  
3. Complete Phase 3: User Story 1  
4. **STOP and VALIDATE**: Drop `sample-data/survey/points.geojson` — preview, confirm, map layer  
5. Demo if ready  

### Incremental Delivery

1. Setup + Foundational → import infrastructure ready  
2. US1 → GIS file import (MVP)  
3. US2 → tabular coordinates  
4. US3 → layer metadata + zoom  
5. US5 + US4 → map ↔ table linkage  
6. US6 → production-grade error handling  
7. US8 + US7 → styles + plugins  
8. Polish → CI and e2e  

### Parallel Team Strategy

| Developer | Stories after Foundational |
|-----------|---------------------------|
| A | US1 → US6 |
| B | US2 → US3 |
| C | US5 → US4 → US8 |
| D | US7 → Polish tests |

---

## Notes

- Total tasks: **134** (T001–T134)
- MVP scope: **Phases 1–3** (T001–T061) = 61 tasks
- All parsers MUST stay in `apps/geolibre-survey/src/workers/import/*.worker.ts`
- Feature geometry stays in `useFeatureStore` — not localStorage
- Do not implement Shapefile/GPKG parsers; stubs only per FR-045
