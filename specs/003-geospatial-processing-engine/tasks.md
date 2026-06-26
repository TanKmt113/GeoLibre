---
description: "Task list for Geospatial Processing Engine (Phase 3)"
---

# Tasks: Geospatial Processing Engine (Phase 3)

**Input**: Design documents from `/specs/003-geospatial-processing-engine/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not explicitly requested in spec — unit and e2e tasks deferred to Polish phase.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label ([US1]–[US10])
- Every task includes an exact file path

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold new packages, dependencies, sample data, workspace wiring

- [x] T001 Create `packages/survey-duckdb/package.json` with workspace name `@survey/duckdb` and exports `./src/index.ts`
- [x] T002 [P] Create `packages/survey-coords/package.json` with workspace name `@survey/coords` and exports `./src/index.ts`
- [x] T003 [P] Create `packages/survey-geometry/package.json` with workspace name `@survey/geometry` and exports `./src/index.ts`
- [x] T004 [P] Create `packages/survey-spatial/package.json` with workspace name `@survey/spatial` and exports `./src/index.ts`
- [x] T005 [P] Create `packages/survey-export/package.json` with workspace name `@survey/export` and exports `./src/index.ts`
- [x] T006 [P] Create `packages/survey-validate/package.json` with workspace name `@survey/validate` and exports `./src/index.ts`
- [x] T007 [P] Create `tsconfig.json` for each new package extending root TypeScript config
- [x] T008 Add Phase 3 dependencies to root `package.json`: `@duckdb/duckdb-wasm`, `@turf/turf`, `flatbush`, `shpjs`, `proj4` and `@types/*` where needed
- [x] T009 Add Vite aliases for `@survey/duckdb`, `@survey/coords`, `@survey/geometry`, `@survey/spatial`, `@survey/export`, `@survey/validate` in `apps/geolibre-survey/vite.config.ts`
- [x] T010 [P] Create `scripts/survey/generate-large-csv.mjs` to produce 100k-row test CSV
- [x] T011 [P] Create `sample-data/survey/large/stations-100k.csv` via generator script
- [x] T012 [P] Create `sample-data/survey/vn2000/wgs84-points.geojson` with reference WGS84 points
- [x] T013 [P] Create `sample-data/survey/vn2000/expected-vn2000-hanoi.csv` reference output for QA
- [x] T014 [P] Create `sample-data/survey/shapefile/` fixtures: `parcels.zip` (with PRJ), `parcels-no-prj.zip`
- [x] T015 [P] Create `sample-data/survey/validation/defects.geojson` with planted geometry/CRS defects
- [x] T016 Bump `PROJECT_SCHEMA_VERSION` to `1.2.0` in `packages/survey-core/src/types/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Processing types, worker protocols, stores, engine contracts — MUST complete before user stories

**⚠️ CRITICAL**: No user story work until this phase is complete

- [x] T017 Define processing domain types (`TableRegistration`, `QueryJob`, `CrsAssignment`, `TransformationJob`, `ValidationReport`, `ExportJob`) in `packages/survey-core/src/types/processing.ts`
- [x] T018 [P] Define `ProjectionDefinition`, `CrsDetectionResult`, `TransformFailure` in `packages/survey-coords/src/types.ts`
- [x] T019 [P] Define `GeometryOp`, `MeasurementResult` types in `packages/survey-geometry/src/types.ts`
- [x] T020 [P] Define `ExportFormat`, `ExportWizardState` in `packages/survey-export/src/types.ts`
- [x] T021 Extend `WorkerType` with `duckdb`, `transform`, `geometry`, `export`, `validate` in `packages/survey-core/src/types/index.ts`
- [x] T022 Extend `SurveyEventMap` with `duckdb.*`, `coords.*`, `geometry.*`, `export.*`, `crs.*`, `validation.*` in `packages/survey-core/src/events/types.ts`
- [x] T023 Implement `useDuckdbStore` session registry in `packages/survey-core/src/store/duckdb-store.ts`
- [x] T024 [P] Implement `useProcessingStore` for batch/export job state in `packages/survey-core/src/store/processing-store.ts`
- [x] T025 Extend `useAttributeStore` with SQL query state fields in `packages/survey-core/src/store/attribute-store.ts`
- [x] T026 Implement schema `1.1.0` → `1.2.0` migration in `packages/survey-core/src/project/project-serializer.ts`
- [x] T027 Replace stub interfaces with real contracts in `packages/survey-core/src/interfaces/engines.ts`
- [x] T028 Define processing worker message types in `packages/survey-workers/src/processing-protocol.ts`
- [x] T029 [P] Define DuckDB worker message types in `packages/survey-workers/src/duckdb-protocol.ts`
- [x] T030 Extend `WorkerManager` with enqueue, priority queue, retry, resume hooks in `packages/survey-workers/src/worker-manager.ts`
- [x] T031 Implement IndexedDB checkpoint helpers in `packages/survey-core/src/persistence/checkpoint-store.ts`
- [x] T032 Export processing protocols from `packages/survey-workers/src/index.ts`
- [x] T033 Export new stores and types from `packages/survey-core/src/index.ts`
- [x] T034 Extend `WasmLoader` with module slots and `EngineBackend` factory in `packages/survey-wasm/src/loader.ts`
- [x] T035 Implement `WasmBridge` adapters per `contracts/rust-bridge.md` in `packages/survey-wasm/src/bridge.ts`
- [x] T036 Create `apps/geolibre-survey/src/workers/processing-bundles.ts` with `?worker&url` entries for duckdb/transform/geometry/export/validate workers
- [x] T037 Register processing services skeleton in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: Foundation ready — user story implementation can begin

---

## Phase 3: User Story 1 — SQL-Backed Attribute Table (Priority: P1) 🎯 MVP

**Goal**: DuckDB-backed attribute exploration with SQL pagination, virtual scroll, column controls, filtered export

**Independent Test**: Import 100k-row CSV; filter `elevation > 100`, sort, paginate, toggle columns — UI stays responsive

### Implementation for User Story 1

- [x] T038 [P] [US1] Implement `DatabaseManager` lifecycle in `packages/survey-duckdb/src/database-manager.ts`
- [x] T039 [P] [US1] Implement `QueryService` with parameterized queries in `packages/survey-duckdb/src/query-service.ts`
- [x] T040 [P] [US1] Implement `TableProvider` page builder in `packages/survey-duckdb/src/table-provider.ts`
- [x] T041 [P] [US1] Implement `QueryHistory` ring buffer in `packages/survey-duckdb/src/query-history.ts`
- [x] T042 [P] [US1] Implement `ResultCache` LRU in `packages/survey-duckdb/src/result-cache.ts`
- [x] T043 [US1] Implement `duckdb.worker.ts` init/register/query handlers in `apps/geolibre-survey/src/workers/duckdb/duckdb.worker.ts`
- [x] T044 [US1] Wire `DatabaseManager` to DuckDB worker via `WorkerManager` in `packages/survey-duckdb/src/database-manager.ts`
- [x] T045 [US1] Hook `ImportManager.confirmImport` to register DuckDB table on layer add in `packages/survey-import/src/import-manager.ts`
- [x] T046 [US1] Rewrite `attribute-table.tsx` to fetch pages via `TableProvider` in `apps/geolibre-survey/src/modules/attribute/attribute-table.tsx`
- [x] T047 [P] [US1] Extend `attribute-toolbar.tsx` with SQL-safe filter/sort UI in `apps/geolibre-survey/src/modules/attribute/attribute-toolbar.tsx`
- [x] T048 [P] [US1] Create `column-settings.tsx` for visibility and freeze columns in `apps/geolibre-survey/src/modules/attribute/column-settings.tsx`
- [x] T049 [US1] Publish `duckdb.tableRegistered` events on import complete in `packages/survey-duckdb/src/database-manager.ts`
- [x] T050 [US1] Export public API from `packages/survey-duckdb/src/index.ts`
- [x] T051 [US1] Add filtered-result export trigger from attribute toolbar in `apps/geolibre-survey/src/modules/attribute/attribute-toolbar.tsx`

**Checkpoint**: User Story 1 independently testable — million-row SQL attribute browsing

---

## Phase 4: User Story 2 — VN-2000 Batch Coordinate Transform (Priority: P1)

**Goal**: Batch transform 100–1M points between WGS84, VN-2000, UTM, Web Mercator with progress/cancel/resume

**Independent Test**: Transform `wgs84-points.geojson` to Hanoi VN-2000 3° zone; verify summary counts and coordinate ranges

### Implementation for User Story 2

- [x] T052 [P] [US2] Create `packages/survey-coords/data/vn2000-zones.json` with 63 provinces (3° and 6° zones)
- [x] T053 [P] [US2] Implement `ProjectionRegistry` in `packages/survey-coords/src/projection-registry.ts`
- [x] T054 [P] [US2] Implement `Proj4Transformer` in `packages/survey-coords/src/coordinate-transformer.ts`
- [x] T055 [US2] Implement `CoordinateEngine` with single-point `transform()` in `packages/survey-coords/src/coordinate-engine.ts`
- [x] T056 [US2] Implement `batchTransform` with chunked processing in `packages/survey-coords/src/coordinate-engine.ts`
- [x] T057 [US2] Implement `transform.worker.ts` in `apps/geolibre-survey/src/workers/coords/transform.worker.ts`
- [x] T058 [US2] Wire checkpoint save/resume via `checkpoint-store.ts` in `packages/survey-coords/src/coordinate-engine.ts`
- [x] T059 [P] [US2] Create `batch-transform-dialog.tsx` UI in `apps/geolibre-survey/src/modules/coords/batch-transform-dialog.tsx`
- [x] T060 [US2] Publish `coords.transformProgress` and `coords.transformCompleted` events in `packages/survey-coords/src/coordinate-engine.ts`
- [x] T061 [US2] Create output layer from batch transform results in `apps/geolibre-survey/src/modules/coords/batch-transform-dialog.tsx`
- [x] T062 [US2] Export public API from `packages/survey-coords/src/index.ts`
- [x] T063 [US2] Register `CoordinateEngine` in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: User Story 2 independently testable — VN-2000 batch conversion

---

## Phase 5: User Story 3 — CRS Detection & Assignment Wizard (Priority: P1)

**Goal**: Auto-detect CRS from metadata/ranges; wizard when uncertain; persist assignment

**Independent Test**: Import shapefile without PRJ → wizard blocks map until CRS confirmed

### Implementation for User Story 3

- [x] T064 [P] [US3] Implement `CrsDetector` heuristics in `packages/survey-coords/src/crs-detector.ts`
- [x] T065 [US3] Integrate CRS detection into import preview flow in `packages/survey-import/src/import-manager.ts`
- [x] T066 [P] [US3] Create `crs-wizard.tsx` dialog in `apps/geolibre-survey/src/modules/coords/crs-wizard.tsx`
- [x] T067 [US3] Block layer map display until `CrsAssignment` confirmed in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T068 [US3] Persist `CrsAssignment` in layer metadata (schema 1.2.0) in `packages/survey-core/src/project/project-serializer.ts`
- [x] T069 [US3] Publish `crs.wizardOpened` and `crs.assigned` events in `packages/survey-coords/src/crs-detector.ts`
- [x] T070 [US3] Add CRS override action in property panel in `apps/geolibre-survey/src/modules/layout/property-panel.tsx`

**Checkpoint**: User Story 3 independently testable — CRS detection and wizard

---

## Phase 6: User Story 4 — Shapefile Import (Priority: P2)

**Goal**: Import SHP/SHX/DBF/ZIP; PRJ mapping; CRS wizard when PRJ missing

**Independent Test**: Import `parcels.zip` and `parcels-no-prj.zip`; verify layers and CRS handling

### Implementation for User Story 4

- [x] T071 [P] [US4] Implement `shapefile.worker.ts` preview/parse in `apps/geolibre-survey/src/workers/import/shapefile.worker.ts`
- [x] T072 [US4] Enable shapefile importer in `packages/survey-import/src/builtins.ts` (`supported: true`)
- [x] T073 [US4] Register shapefile worker URL in `apps/geolibre-survey/src/workers/import-bundles.ts` and `apps/geolibre-survey/src/core/providers.tsx`
- [x] T074 [US4] Parse `.prj` WKT via `ProjectionRegistry.lookupFromWkt` in `apps/geolibre-survey/src/workers/import/shapefile.worker.ts`
- [x] T075 [US4] Register imported shapefile attributes in DuckDB on confirm in `packages/survey-import/src/import-manager.ts`
- [x] T076 [US4] Add shapefile to import file accept list in `apps/geolibre-survey/src/modules/import/import-file-host.tsx`
- [x] T077 [US4] Trigger CRS wizard when PRJ missing on shapefile confirm in `packages/survey-import/src/import-manager.ts`

**Checkpoint**: User Story 4 independently testable — shapefile import end-to-end

---

## Phase 7: User Story 5 — Geometry Measurements & Operations (Priority: P2)

**Goal**: Distance, area, buffer, union, nearest point, etc. via GeometryEngine in workers

**Independent Test**: Buffer a polygon layer; measure distance between two points; verify map overlay

### Implementation for User Story 5

- [x] T078 [P] [US5] Implement Turf-backed operation modules in `packages/survey-geometry/src/operations/`
- [x] T079 [US5] Implement `GeometryEngine.run()` with worker threshold in `packages/survey-geometry/src/geometry-engine.ts`
- [x] T080 [US5] Implement `geometry.worker.ts` in `apps/geolibre-survey/src/workers/geometry/geometry.worker.ts`
- [x] T081 [P] [US5] Create `geometry-tools-panel.tsx` in `apps/geolibre-survey/src/modules/processing/geometry-tools-panel.tsx`
- [x] T082 [US5] Render temporary result overlays on map in `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [x] T083 [US5] Register `GeometryEngine` in `apps/geolibre-survey/src/core/providers.tsx`
- [x] T084 [US5] Export public API from `packages/survey-geometry/src/index.ts`

**Checkpoint**: User Story 5 independently testable — geometry tools panel

---

## Phase 8: User Story 6 — Spatial Search & Hit Testing (Priority: P2)

**Goal**: Flatbush spatial index for viewport, bbox, nearest, click hit-test on dense layers

**Independent Test**: 50k+ points; click selection and nearest query under 500 ms

### Implementation for User Story 6

- [x] T085 [P] [US6] Implement `SpatialIndex` with Flatbush in `packages/survey-spatial/src/spatial-index.ts`
- [x] T086 [P] [US6] Implement `viewport-query.ts` helpers in `packages/survey-spatial/src/viewport-query.ts`
- [x] T087 [US6] Rebuild index on `featureRevision` change in `packages/survey-map/src/layer-sync-controller.ts`
- [x] T088 [US6] Upgrade `feature-query.ts` to use spatial index when feature count > 5000 in `packages/survey-map/src/interaction/feature-query.ts`
- [x] T089 [US6] Wire map click hit-test through index in `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [x] T090 [US6] Export public API from `packages/survey-spatial/src/index.ts`

**Checkpoint**: User Story 6 independently testable — fast spatial queries

---

## Phase 9: User Story 7 — Data Quality Validation (Priority: P2)

**Goal**: Validation report for geometry, CRS, encoding, duplicate points

**Independent Test**: Run validation on `defects.geojson`; all planted issues appear in report

### Implementation for User Story 7

- [x] T091 [P] [US7] Implement validation rules in `packages/survey-validate/src/rules/`
- [x] T092 [US7] Implement `ValidationEngine` orchestrator in `packages/survey-validate/src/validation-engine.ts`
- [x] T093 [US7] Implement `validate.worker.ts` in `apps/geolibre-survey/src/workers/validate/validate.worker.ts`
- [x] T094 [P] [US7] Create `validation-report-panel.tsx` in `apps/geolibre-survey/src/modules/processing/validation-report-panel.tsx`
- [x] T095 [US7] Link validation findings to map flash/highlight in `apps/geolibre-survey/src/modules/processing/validation-report-panel.tsx`
- [x] T096 [US7] Export public API from `packages/survey-validate/src/index.ts`

**Checkpoint**: User Story 7 independently testable — validation report

---

## Phase 10: User Story 8 — Export Wizard (Priority: P2)

**Goal**: Export GeoJSON, CSV, Excel, KML, GPX with scope and CRS; stubs for SHP/DXF/DWG

**Independent Test**: Export filtered attribute query to CSV; re-import and verify row count

### Implementation for User Story 8

- [x] T097 [P] [US8] Implement writers (`geojson`, `csv`, `excel`, `kml`, `gpx`) in `packages/survey-export/src/writers/`
- [x] T098 [P] [US8] Stub writers for `shapefile`, `dxf`, `dwg` in `packages/survey-export/src/writers/`
- [x] T099 [US8] Implement `ExportEngine` job orchestration in `packages/survey-export/src/export-engine.ts`
- [x] T100 [US8] Implement `export.worker.ts` chunked export in `apps/geolibre-survey/src/workers/export/export.worker.ts`
- [x] T101 [P] [US8] Create `export-wizard.tsx` in `apps/geolibre-survey/src/modules/export/export-wizard.tsx`
- [x] T102 [US8] Wire attribute-table filtered export to `ExportEngine` in `apps/geolibre-survey/src/modules/attribute/attribute-toolbar.tsx`
- [x] T103 [US8] Export public API from `packages/survey-export/src/index.ts`

**Checkpoint**: User Story 8 independently testable — export wizard

---

## Phase 11: User Story 9 — Background Processing Task Queue (Priority: P3)

**Goal**: Unified task queue with priority, cancel, retry, resume across processing jobs

**Independent Test**: Run three jobs; cancel one, retry one failed, resume one interrupted

### Implementation for User Story 9

- [x] T104 [US9] Implement worker pool config (`maxConcurrent: 2`) in `apps/geolibre-survey/src/workers/pool/worker-pool.ts`
- [x] T105 [US9] Extend `task-queue-panel.tsx` for transform/export/validate jobs in `apps/geolibre-survey/src/modules/notifications/task-queue-panel.tsx`
- [x] T106 [US9] Implement `retry()` and `resume()` on `WorkerManager` in `packages/survey-workers/src/worker-manager.ts`
- [x] T107 [US9] Add priority field to job enqueue across engines in `packages/survey-workers/src/worker-manager.ts`
- [x] T108 [US9] Persist optional `processingJobSummaries` audit in project serializer in `packages/survey-core/src/project/project-serializer.ts`
- [x] T109 [US9] Wire cancel buttons for all processing job types in `apps/geolibre-survey/src/modules/notifications/task-queue-panel.tsx`

**Checkpoint**: User Story 9 independently testable — full job lifecycle

---

## Phase 12: User Story 10 — Developer Diagnostics (Priority: P3)

**Goal**: DuckDB console, worker monitor, projection viewer, performance overlay (dev mode)

**Independent Test**: Enable developer mode; panels show live metrics during active job

### Implementation for User Story 10

- [x] T110 [P] [US10] Create `duckdb-console.tsx` read-only SQL console in `apps/geolibre-survey/src/modules/devtools/duckdb-console.tsx`
- [x] T111 [P] [US10] Create `worker-monitor.tsx` in `apps/geolibre-survey/src/modules/devtools/worker-monitor.tsx`
- [x] T112 [P] [US10] Create `performance-panel.tsx` memory/FPS overlay in `apps/geolibre-survey/src/modules/devtools/performance-panel.tsx`
- [x] T113 [US10] Create `projection-viewer.tsx` in `apps/geolibre-survey/src/modules/coords/projection-viewer.tsx`
- [x] T114 [US10] Add `developerMode` toggle in settings in `apps/geolibre-survey/src/modules/settings/settings-dialog.tsx`
- [x] T115 [US10] Gate devtools panels behind `developerMode` in `apps/geolibre-survey/src/modules/layout/gis-layout.tsx`

**Checkpoint**: User Story 10 independently testable — developer diagnostics

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Tests, e2e, CI, i18n, docs, performance guards

- [x] T116 [P] Unit test `TableProvider` SQL builder in `tests/survey/duckdb/table-provider.test.ts`
- [x] T117 [P] Unit test `ProjectionRegistry` VN-2000 lookup in `tests/survey/coords/projection-registry.test.ts`
- [x] T118 [P] Unit test `CrsDetector` range heuristics in `tests/survey/coords/crs-detector.test.ts`
- [x] T119 [P] Unit test `GeometryEngine` distance/buffer in `tests/survey/geometry/geometry-operations.test.ts`
- [x] T120 [P] Unit test `SpatialIndex` nearest query in `tests/survey/spatial/spatial-index.test.ts`
- [x] T121 [P] Unit test `ValidationEngine` defect detection in `tests/survey/validate/validation-engine.test.ts`
- [x] T122 E2E DuckDB attribute filter smoke in `e2e/survey/processing.spec.ts`
- [x] T123 E2E VN-2000 batch transform smoke in `e2e/survey/processing.spec.ts`
- [x] T124 E2E shapefile import in `e2e/survey/shapefile-import.spec.ts`
- [x] T125 E2E export round-trip in `e2e/survey/processing.spec.ts`
- [x] T126 Add Phase 3 jobs to root `npm run ci` in `package.json` (ensure `test:survey` covers new tests)
- [x] T127 [P] Add `processing.*`, `coords.*`, `export.*`, `validation.*` i18n keys to `apps/geolibre-survey/src/i18n/locales/en.json`
- [x] T128 [P] Add Vietnamese translations in `apps/geolibre-survey/src/i18n/locales/vi.json`
- [x] T129 Add `data-testid` attributes for CRS wizard, export wizard, validation report in respective module files
- [x] T130 Implement SQL injection guard (column whitelist) in `packages/survey-duckdb/src/table-provider.ts`
- [x] T131 Validate `specs/003-geospatial-processing-engine/quickstart.md` steps and update if paths drift

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **blocks all user stories**
- **User Stories (Phase 3–12)**: Depend on Foundational completion
- **Polish (Phase 13)**: Depends on desired user stories being complete

### User Story Dependencies

| Story | Priority | Depends on | Independent test |
|-------|----------|------------|------------------|
| US1 | P1 | Foundational | 100k-row SQL attribute browse |
| US2 | P1 | Foundational | VN-2000 batch transform |
| US3 | P1 | US2 (ProjectionRegistry) | CRS wizard on ambiguous import |
| US4 | P2 | US1 (DuckDB register), US3 (CRS wizard) | Shapefile import ± PRJ |
| US5 | P2 | Foundational | Geometry tools on sample layer |
| US6 | P2 | US1 (large layers) | Spatial hit-test 50k points |
| US7 | P2 | Foundational | Validation report on defects.geojson |
| US8 | P2 | US1 (query scope export) | Export filtered CSV round-trip |
| US9 | P3 | US2, US7, US8 (jobs exist) | Cancel/retry/resume three jobs |
| US10 | P3 | US1, US2, US9 | Dev panels show live metrics |

**Recommended order**: Setup → Foundational → US1 → US2 → US3 → US4 → US5 + US6 (parallel) → US7 + US8 (parallel) → US9 → US10 → Polish

### Parallel Opportunities

- **Phase 1**: T002–T015 all [P] after T001
- **Phase 2**: T018–T020, T024–T025, T029, T034–T035 in parallel after T017
- **US1**: T038–T042, T047–T048 in parallel
- **US2**: T052–T054, T059 in parallel
- **US5 + US6**: Different developers after US1
- **US7 + US8**: Parallel after US1
- **Polish**: T116–T121, T127–T128 in parallel

### Parallel Example: User Story 1

```bash
# Core DuckDB package in parallel:
T038 database-manager.ts
T039 query-service.ts
T040 table-provider.ts
T041 query-history.ts
T042 result-cache.ts

# UI shells in parallel after T044:
T047 attribute-toolbar.tsx
T048 column-settings.tsx
```

### Parallel Example: User Story 2

```bash
T052 vn2000-zones.json
T053 projection-registry.ts
T054 coordinate-transformer.ts
# Then T055–T056 sequential (CoordinateEngine)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (DuckDB attribute table)
4. **STOP and VALIDATE**: 100k-row filter/sort/page on sample CSV
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → processing infrastructure ready
2. US1 → SQL attribute table (MVP)
3. US2 + US3 → VN-2000 + CRS wizard
4. US4 → Shapefile
5. US5 + US6 → Geometry + spatial index
6. US7 + US8 → Validation + export
7. US9 + US10 → Task queue polish + devtools
8. Polish → CI, e2e, i18n

### Parallel Team Strategy

| Developer | Stories after Foundational |
|-----------|---------------------------|
| A | US1 → US8 (data path) |
| B | US2 → US3 → US4 (coordinates + shapefile) |
| C | US5 → US6 → US7 (geometry + spatial + validation) |
| D | US9 → US10 → Polish |

---

## Notes

- Total tasks: **131** (T001–T131)
- MVP scope: **Phases 1–3** (T001–T051) = 51 tasks
- All DuckDB/transform/geometry/validate/export parsers MUST stay in `apps/geolibre-survey/src/workers/`
- DuckDB is analytical source of truth for attributes; FeatureStore remains for map sync
- Do not implement DXF/DWG/LiDAR/COG parsers; export stubs only per FR-047
