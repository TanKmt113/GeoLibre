---
description: "Task list for CAD, COGO & Survey Professional Suite (Phase 4)"
---

# Tasks: CAD, COGO & Survey Professional Suite (Phase 4)

**Input**: Design documents from `/specs/004-cad-cogo-survey/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: FR-200 requires sample datasets and automated tests — unit/e2e tasks in Polish phase.

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label ([US1]–[US12])
- Every task includes an exact file path

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold new packages, dependencies, sample data, workspace wiring

- [x] T001 Create `packages/survey-cad/package.json` with workspace name `@survey/cad` and exports `./src/index.ts`
- [x] T002 [P] Create `packages/survey-cogo/package.json` with workspace name `@survey/cogo` and exports `./src/index.ts`
- [x] T003 [P] Create `packages/survey-topology/package.json` with workspace name `@survey/topology` and exports `./src/index.ts`
- [x] T004 [P] Create `packages/survey-snap/package.json` with workspace name `@survey/snap` and exports `./src/index.ts`
- [x] T005 [P] Create `packages/survey-parcel/package.json` with workspace name `@survey/parcel` and exports `./src/index.ts`
- [x] T006 [P] Create `packages/survey-print/package.json` with workspace name `@survey/print` and exports `./src/index.ts`
- [x] T007 [P] Create `packages/survey-reports/package.json` with workspace name `@survey/reports` and exports `./src/index.ts`
- [x] T008 [P] Create `tsconfig.json` for each new package extending root TypeScript config
- [x] T009 Add Phase 4 dependencies to root `package.json`: `dxf-parser`, `jsts`, `pdf-lib` and `@types/*` where needed
- [x] T010 Add Vite aliases for `@survey/cad`, `@survey/cogo`, `@survey/topology`, `@survey/snap`, `@survey/parcel`, `@survey/print`, `@survey/reports` in `apps/geolibre-survey/vite.config.ts`
- [x] T011 [P] Create `sample-data/survey/cad/mixed-entities-r12.dxf` fixture with POINT/LINE/LWPOLYLINE/TEXT
- [x] T012 [P] Create `sample-data/survey/cad/mixed-entities-r2000.dxf` fixture with blocks and hatches
- [x] T013 [P] Create `sample-data/survey/cad/mixed-entities-r2004.dxf` and `sample-data/survey/cad/mixed-entities-r2007.dxf` fixtures
- [x] T014 [P] Create `sample-data/survey/cogo/closed-traverse.json` reference input for COGO QA
- [x] T015 [P] Create `sample-data/survey/cogo/resection.json` and `sample-data/survey/cogo/expected-results.json` reference vectors
- [x] T016 [P] Create `sample-data/survey/parcel/cadastral-parcels.geojson` split/merge fixtures
- [x] T017 [P] Create `sample-data/survey/topology/invalid-polygons.geojson` repair seed data
- [x] T018 Bump `PROJECT_SCHEMA_VERSION` to `1.3.0` in `packages/survey-core/src/types/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: CAD/COGO domain types, worker protocols, stores, engine contracts — MUST complete before user stories

**⚠️ CRITICAL**: No user story work until this phase is complete

- [x] T019 Define CAD domain types (`CadLayerMetadata`, `CadEntityMetadata`, `CadImportResult`, `DxfImportOptions`) in `packages/survey-cad/src/types.ts`
- [x] T020 [P] Define COGO types (`CogoOp`, `CogoResult`, `SurveyPoint`, `TraverseLeg`) in `packages/survey-cogo/src/types.ts`
- [x] T021 [P] Define topology types (`TopologyOp`, `TopologyValidationReport`, `TopologyIssue`) in `packages/survey-topology/src/types.ts`
- [x] T022 [P] Define snap types (`SnapMode`, `SnapHit`, `SnapConfiguration`) in `packages/survey-snap/src/types.ts`
- [x] T023 [P] Define parcel types (`ParcelSplitInput`, `ParcelEditResult`) in `packages/survey-parcel/src/types.ts`
- [x] T024 [P] Define print types (`PrintLayout`, `LayoutElement`, `MapFrameSpec`) in `packages/survey-print/src/types.ts`
- [x] T025 [P] Define report types (`ReportType`, `ReportRequest`, `ReportArtifact`) in `packages/survey-reports/src/types.ts`
- [x] T026 Extend `WorkerType` with `cad`, `cogo`, `topology` in `packages/survey-core/src/types/index.ts`
- [x] T027 Extend `SurveyEventMap` with `cad.*`, `cogo.*`, `topology.*`, `snap.*`, `parcel.*`, `edit.*`, `print.*`, `report.*` in `packages/survey-core/src/events/types.ts`
- [x] T028 Implement `useCadStore` for CAD layer states in `packages/survey-core/src/store/cad-store.ts`
- [x] T029 [P] Implement `useCogoStore` for COGO job summaries in `packages/survey-core/src/store/cogo-store.ts`
- [x] T030 [P] Implement `useEditorStore` for active tool and snap modes in `packages/survey-core/src/store/editor-store.ts`
- [x] T031 [P] Implement `useMeasurementStore` for session measurement history in `packages/survey-core/src/store/measurement-store.ts`
- [x] T032 Implement schema `1.2.0` → `1.3.0` migration in `packages/survey-core/src/project/project-serializer.ts`
- [x] T033 Extend engine interfaces (`CadEngine`, `CogoEngine`, `TopologyEngine`, `SnapEngine`) in `packages/survey-core/src/interfaces/engines.ts`
- [x] T034 Define CAD worker message types per `contracts/cad-engine.md` in `packages/survey-workers/src/cad-protocol.ts`
- [x] T035 [P] Define COGO worker message types in `packages/survey-workers/src/cogo-protocol.ts`
- [x] T036 [P] Define topology worker message types in `packages/survey-workers/src/topology-protocol.ts`
- [x] T037 Export new protocols from `packages/survey-workers/src/index.ts`
- [x] T038 Extend `WasmModuleId` and `EngineBackend` matrix per `contracts/rust-bridge.md` in `packages/survey-wasm/src/loader.ts`
- [x] T039 Create `apps/geolibre-survey/src/workers/processing-bundles.ts` entries for cad/cogo/topology workers
- [x] T040 Register CAD/COGO/topology service skeletons in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: Foundation ready — user story implementation can begin

---

## Phase 3: User Story 1 — Import CAD Drawings as Survey Layers (Priority: P1) 🎯 MVP

**Goal**: Production DXF import (R12–2007) with CAD layer symbology, block support, streaming progress

**Independent Test**: Import `sample-data/survey/cad/mixed-entities-r2000.dxf`; verify layer list, colors, VN-2000 alignment

### Implementation for User Story 1

- [x] T041 [P] [US1] Implement DXF parser wrapper in `packages/survey-cad/src/dxf/parser.ts` using `dxf-parser`
- [x] T042 [P] [US1] Implement entity mapper (DXF → GeoFeature + CadEntityMetadata) in `packages/survey-cad/src/dxf/entity-mapper.ts`
- [x] T043 [P] [US1] Implement style extractor (layer color, linetype, lineweight) in `packages/survey-cad/src/dxf/style-extractor.ts`
- [x] T044 [P] [US1] Implement block expander for INSERT/nested blocks in `packages/survey-cad/src/dxf/block-expander.ts`
- [x] T045 [US1] Implement `CadImportEngine` orchestrator in `packages/survey-cad/src/cad-import-engine.ts`
- [x] T046 [US1] Implement `cad.worker.ts` with streaming batch postMessage in `apps/geolibre-survey/src/workers/cad/cad.worker.ts`
- [x] T047 [US1] Wire `CadImportEngine` to worker via `WorkerManager` in `packages/survey-cad/src/cad-import-engine.ts`
- [x] T048 [P] [US1] Create `dxf-import-options.tsx` dialog in `apps/geolibre-survey/src/modules/cad/dxf-import-options.tsx`
- [x] T049 [US1] Add DXF file route to Add Data menu in `apps/geolibre-survey/src/modules/import/add-data-menu.tsx`
- [x] T050 [US1] Map imported CAD layers to `CadLayerMetadata` on layer create in `packages/survey-cad/src/cad-import-engine.ts`
- [x] T051 [US1] Publish `cad.import.progress` and `cad.import.completed` events in `packages/survey-cad/src/cad-import-engine.ts`
- [x] T052 [US1] Handle partial import warnings for unsupported entities in `packages/survey-cad/src/dxf/entity-mapper.ts`
- [x] T053 [US1] Export public API from `packages/survey-cad/src/index.ts`

**Checkpoint**: User Story 1 independently testable — DXF import with layer symbology

---

## Phase 4: User Story 2 — Export Survey Deliverables to DXF (Priority: P1)

**Goal**: Production DXF export with metric units, VN-2000 coords, layer symbology, correct extents

**Independent Test**: Export VN-2000 layer to DXF; open in AutoCAD viewer; verify coordinates and extents

### Implementation for User Story 2

- [ ] T054 [P] [US2] Implement structured DXF writer (HEADER, TABLES, ENTITIES) in `packages/survey-cad/src/dxf/writer.ts`
- [ ] T055 [P] [US2] Implement layer table writer with color/linetype in `packages/survey-cad/src/dxf/layer-writer.ts`
- [ ] T056 [US2] Replace Phase 3 DXF stub with production writer in `packages/survey-export/src/writers/dxf.ts`
- [ ] T057 [US2] Implement `exportDxf` in `CadImportEngine` / cad engine facade in `packages/survey-cad/src/cad-import-engine.ts`
- [ ] T058 [US2] Add DXF export handler to `cad.worker.ts` in `apps/geolibre-survey/src/workers/cad/cad.worker.ts`
- [ ] T059 [US2] Wire DXF format path in export wizard to `@survey/cad` writer in `apps/geolibre-survey/src/modules/export/export-wizard.tsx`
- [ ] T060 [US2] Write `$INSUNITS=6` and zoom extents calculation in `packages/survey-cad/src/dxf/writer.ts`
- [ ] T061 [US2] Support filtered subset export scope from Phase 3 patterns in `packages/survey-export/src/export-engine.ts`
- [ ] T062 [US2] Publish `cad.export.completed` events in `packages/survey-cad/src/cad-import-engine.ts`

**Checkpoint**: User Story 2 independently testable — DXF round-trip export

---

## Phase 5: User Story 3 — Perform COGO Calculations in the Field (Priority: P1)

**Goal**: Unified COGO workspace for traverse, resection, curves, forward/inverse, intersections

**Independent Test**: Run closed traverse on `sample-data/survey/cogo/closed-traverse.json`; verify closure within 5 mm

### Implementation for User Story 3

- [ ] T063 [P] [US3] Implement bearing/azimuth/forward/inverse ops in `packages/survey-cogo/src/operations/basic.ts`
- [ ] T064 [P] [US3] Implement traverse adjustment in `packages/survey-cogo/src/operations/traverse.ts`
- [ ] T065 [P] [US3] Implement resection solver in `packages/survey-cogo/src/operations/resection.ts`
- [ ] T066 [P] [US3] Implement intersection ops in `packages/survey-cogo/src/operations/intersection.ts`
- [ ] T067 [P] [US3] Implement circular/spiral curve stakeout in `packages/survey-cogo/src/operations/curves.ts`
- [ ] T068 [P] [US3] Implement offset/station/chainage ops in `packages/survey-cogo/src/operations/offset.ts`
- [ ] T069 [US3] Implement `CogoEngine` with `run()` and `validate()` in `packages/survey-cogo/src/cogo-engine.ts`
- [ ] T070 [US3] Implement `cogo.worker.ts` for batch ops in `apps/geolibre-survey/src/workers/cogo/cogo.worker.ts`
- [ ] T071 [US3] Wire worker offload threshold (>100 legs) in `packages/survey-cogo/src/cogo-engine.ts`
- [ ] T072 [P] [US3] Create `cogo-workspace.tsx` unified calculation UI in `apps/geolibre-survey/src/modules/cogo/cogo-workspace.tsx`
- [ ] T073 [P] [US3] Create `cogo-operation-forms.tsx` per-operation input panels in `apps/geolibre-survey/src/modules/cogo/cogo-operation-forms.tsx`
- [ ] T074 [US3] Add apply-to-map action for COGO result points in `apps/geolibre-survey/src/modules/cogo/cogo-workspace.tsx`
- [ ] T075 [US3] Publish `cogo.completed` and `cogo.failed` events in `packages/survey-cogo/src/cogo-engine.ts`
- [ ] T076 [US3] Register `CogoEngine` in `apps/geolibre-survey/src/core/providers.tsx`
- [ ] T077 [US3] Export public API from `packages/survey-cogo/src/index.ts`

**Checkpoint**: User Story 3 independently testable — COGO reference vectors pass

---

## Phase 6: User Story 4 — Measure and Document Survey Quantities (Priority: P1)

**Goal**: Interactive measure tools with session history for distance, area, bearing, profile

**Independent Test**: Measure area on `sample-data/survey/parcel/cadastral-parcels.geojson`; verify against reference area

### Implementation for User Story 4

- [ ] T078 [P] [US4] Create `measure-toolbar.tsx` with distance/area/bearing tools in `apps/geolibre-survey/src/modules/survey/measure-toolbar.tsx`
- [ ] T079 [P] [US4] Create `measurement-history-panel.tsx` in `apps/geolibre-survey/src/modules/survey/measurement-history-panel.tsx`
- [ ] T080 [US4] Wire measure tools to `GeometryEngine` in `apps/geolibre-survey/src/modules/survey/measure-toolbar.tsx`
- [ ] T081 [US4] Persist measurements to `useMeasurementStore` in `packages/survey-core/src/store/measurement-store.ts`
- [ ] T082 [US4] Display ground vs grid distance with project CRS in `apps/geolibre-survey/src/modules/survey/measure-toolbar.tsx`
- [ ] T083 [P] [US4] Create `profile-chart.tsx` for polyline profile display in `apps/geolibre-survey/src/modules/survey/profile-chart.tsx`
- [ ] T084 [US4] Implement cross-section table generation in `apps/geolibre-survey/src/modules/survey/profile-chart.tsx`
- [ ] T085 [US4] Add measure toolbar to main layout in `apps/geolibre-survey/src/modules/layout/survey-shell.tsx`
- [ ] T086 [US4] Format coordinates per VN-2000 display conventions in `apps/geolibre-survey/src/modules/survey/measure-toolbar.tsx`

**Checkpoint**: User Story 4 independently testable — measurement history audit trail

---

## Phase 7: User Story 6 — Run Topology Operations on Vector Data (Priority: P2)

**Goal**: JSTS-backed union, buffer, split, merge, validate, repair in topology worker

**Independent Test**: Union two adjacent parcels; validate self-intersecting polygon from `sample-data/survey/topology/invalid-polygons.geojson`

> **Note**: US6 precedes US5 in execution — parcel editor depends on topology validation (FR-061).

### Implementation for User Story 6

- [ ] T087 [P] [US6] Implement JSTS GeoJSON adapter in `packages/survey-topology/src/jsts-adapter.ts`
- [ ] T088 [US6] Implement `TopologyEngine.run()` for union/difference/buffer/intersection in `packages/survey-topology/src/topology-engine.ts`
- [ ] T089 [US6] Implement split/merge operations in `packages/survey-topology/src/topology-engine.ts`
- [ ] T090 [US6] Implement validate/repair with issue reporting in `packages/survey-topology/src/topology-engine.ts`
- [ ] T091 [US6] Implement `topology.worker.ts` with progress callbacks in `apps/geolibre-survey/src/workers/topology/topology.worker.ts`
- [ ] T092 [US6] Wire worker threshold (>50 features) in `packages/survey-topology/src/topology-engine.ts`
- [ ] T093 [P] [US6] Create `topology-tools-panel.tsx` UI in `apps/geolibre-survey/src/modules/topology/topology-tools-panel.tsx`
- [ ] T094 [US6] Apply topology output to layers via command bus in `apps/geolibre-survey/src/modules/topology/topology-tools-panel.tsx`
- [ ] T095 [US6] Publish `topology.completed` events in `packages/survey-topology/src/topology-engine.ts`
- [ ] T096 [US6] Register `TopologyEngine` in `apps/geolibre-survey/src/core/providers.tsx`
- [ ] T097 [US6] Export public API from `packages/survey-topology/src/index.ts`

**Checkpoint**: User Story 6 independently testable — topology ops without UI freeze

---

## Phase 8: User Story 7 — Draft with CAD-Grade Snapping and Editing (Priority: P2)

**Goal**: AutoCAD-style snapping and edit commands (trim, extend, fillet, move, rotate, etc.)

**Independent Test**: Draw boundary with endpoint snap; trim two crossing lines on sample exercise

### Implementation for User Story 7

- [ ] T098 [P] [US7] Implement Flatbush snap index builder in `packages/survey-snap/src/snap-index.ts`
- [ ] T099 [US7] Implement `SnapEngine.hitTest()` and `getGuides()` in `packages/survey-snap/src/snap-engine.ts`
- [ ] T100 [P] [US7] Create `snap-overlay.ts` dynamic guides renderer in `packages/survey-map/src/snap-overlay.ts`
- [ ] T101 [P] [US7] Create `snap-settings.tsx` mode toggles in `apps/geolibre-survey/src/modules/editor/snap-settings.tsx`
- [ ] T102 [P] [US7] Create `edit-toolbar.tsx` with move/rotate/scale/trim/extend tools in `apps/geolibre-survey/src/modules/editor/edit-toolbar.tsx`
- [ ] T103 [US7] Implement trim/extend line ops in `packages/survey-geometry/src/edit-ops.ts`
- [ ] T104 [US7] Implement fillet/chamfer/offset ops in `packages/survey-geometry/src/edit-ops.ts`
- [ ] T105 [US7] Wrap edit mutations as command bus commands in `packages/survey-core/src/commands/edit-commands.ts`
- [ ] T106 [US7] Block edits on locked/frozen CAD layers in `packages/survey-core/src/commands/edit-commands.ts`
- [ ] T107 [US7] Integrate snap into draw and edit pointer handlers in `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [ ] T108 [US7] Register `SnapEngine` in `apps/geolibre-survey/src/core/providers.tsx`
- [ ] T109 [US7] Export public API from `packages/survey-snap/src/index.ts`

**Checkpoint**: User Story 7 independently testable — snap + trim/extend workflow

---

## Phase 9: User Story 5 — Edit Cadastral Parcels with Topology Safety (Priority: P2)

**Goal**: Split, merge, vertex edit with snap, topology guard, undo/redo

**Independent Test**: Split `sample-data/survey/parcel/cadastral-parcels.geojson` parcel; verify area sum; undo

### Implementation for User Story 5

- [ ] T110 [US5] Implement `ParcelEditor.split()` in `packages/survey-parcel/src/parcel-editor.ts`
- [ ] T111 [US5] Implement `ParcelEditor.merge()` in `packages/survey-parcel/src/parcel-editor.ts`
- [ ] T112 [US5] Implement vertex add/delete/move in `packages/survey-parcel/src/parcel-editor.ts`
- [ ] T113 [US5] Implement topology guard pre-commit via `TopologyEngine` in `packages/survey-parcel/src/topology-guard.ts`
- [ ] T114 [US5] Create command bus commands for parcel ops in `packages/survey-core/src/commands/parcel-commands.ts`
- [ ] T115 [P] [US5] Create `parcel-editor-panel.tsx` UI in `apps/geolibre-survey/src/modules/parcel/parcel-editor-panel.tsx`
- [ ] T116 [US5] Integrate `SnapEngine` into vertex edit mode in `apps/geolibre-survey/src/modules/parcel/parcel-editor-panel.tsx`
- [ ] T117 [US5] Enforce area conservation tolerance check in `packages/survey-parcel/src/parcel-editor.ts`
- [ ] T118 [US5] Block parcel edit on locked layers in `packages/survey-parcel/src/parcel-editor.ts`
- [ ] T119 [US5] Export public API from `packages/survey-parcel/src/index.ts`

**Checkpoint**: User Story 5 independently testable — parcel split/merge with topology

---

## Phase 10: User Story 8 — Manage CAD Layers Like a Drawing Package (Priority: P2)

**Goal**: CAD layer manager with freeze, lock, color, filter, layer state snapshots

**Independent Test**: Import DXF with 20+ layers; freeze/lock/recolor; save and restore layer state

### Implementation for User Story 8

- [ ] T120 [P] [US8] Create `cad-layer-manager.tsx` panel in `apps/geolibre-survey/src/modules/cad/cad-layer-manager.tsx`
- [ ] T121 [US8] Implement freeze/lock/visibility toggles in `packages/survey-core/src/store/cad-store.ts`
- [ ] T122 [US8] Implement layer color/linetype/lineweight/opacity controls in `apps/geolibre-survey/src/modules/cad/cad-layer-manager.tsx`
- [ ] T123 [US8] Implement layer name filter and grouping in `apps/geolibre-survey/src/modules/cad/cad-layer-manager.tsx`
- [ ] T124 [US8] Implement save/restore `LayerStateSnapshot` in `packages/survey-core/src/store/cad-store.ts`
- [ ] T125 [US8] Sync CAD layer styles to map symbology in `packages/survey-map/src/layer-sync-controller.ts`
- [ ] T126 [US8] Block edit attempts on locked layers with user message in `apps/geolibre-survey/src/modules/cad/cad-layer-manager.tsx`

**Checkpoint**: User Story 8 independently testable — CAD layer state management

---

## Phase 11: User Story 9 — Produce Print Layouts and Formal Maps (Priority: P3)

**Goal**: Print composer with map frame, north arrow, scale bar, legend, grid, title block → PDF

**Independent Test**: Create A3 layout; export PDF; verify scale bar and grid legibility

### Implementation for User Story 9

- [ ] T127 [P] [US9] Implement `PrintEngine.createLayout()` in `packages/survey-print/src/print-layout.ts`
- [ ] T128 [US9] Implement PDF exporter with `pdf-lib` in `packages/survey-print/src/pdf-exporter.ts`
- [ ] T129 [P] [US9] Create `print-composer.tsx` layout editor in `apps/geolibre-survey/src/modules/print/print-composer.tsx`
- [ ] T130 [P] [US9] Create layout element components (north arrow, scale bar, legend) in `apps/geolibre-survey/src/modules/print/layout-elements.tsx`
- [ ] T131 [US9] Implement map frame capture from MapLibre canvas in `packages/survey-print/src/print-layout.ts`
- [ ] T132 [US9] Implement coordinate grid labels for VN-2000 in `apps/geolibre-survey/src/modules/print/layout-elements.tsx`
- [ ] T133 [US9] Support A4/A3/A2/A1/A0 and custom page sizes in `packages/survey-print/src/pdf-exporter.ts`
- [ ] T134 [US9] Persist `PrintLayout` in project schema 1.3.0 in `packages/survey-core/src/project/project-serializer.ts`
- [ ] T135 [US9] Export public API from `packages/survey-print/src/index.ts`

**Checkpoint**: User Story 9 independently testable — A3 PDF print layout

---

## Phase 12: User Story 10 — Generate Survey Reports for Delivery (Priority: P3)

**Goal**: Coordinate, traverse, area, parcel reports → PDF/Excel/CSV

**Independent Test**: Generate traverse report from COGO job; compare to reference output

### Implementation for User Story 10

- [ ] T136 [P] [US10] Implement coordinate table report generator in `packages/survey-reports/src/templates/coordinate-table.ts`
- [ ] T137 [P] [US10] Implement traverse report generator in `packages/survey-reports/src/templates/traverse-report.ts`
- [ ] T138 [P] [US10] Implement area/parcel report generators in `packages/survey-reports/src/templates/area-report.ts`
- [ ] T139 [US10] Implement `ReportEngine.generate()` orchestrator in `packages/survey-reports/src/report-engine.ts`
- [ ] T140 [US10] Wire PDF output via `pdf-lib` in `packages/survey-reports/src/report-engine.ts`
- [ ] T141 [US10] Wire Excel/CSV output via `@survey/export` writers in `packages/survey-reports/src/report-engine.ts`
- [ ] T142 [P] [US10] Create `report-wizard.tsx` UI in `apps/geolibre-survey/src/modules/reports/report-wizard.tsx`
- [ ] T143 [US10] Enqueue large reports via task queue in `packages/survey-reports/src/report-engine.ts`
- [ ] T144 [US10] Add plugin slot for custom report templates in `packages/survey-plugins/src/types.ts`
- [ ] T145 [US10] Export public API from `packages/survey-reports/src/index.ts`

**Checkpoint**: User Story 10 independently testable — traverse report matches reference

---

## Phase 13: User Story 11 — Label, Symbolize, and Start from Templates (Priority: P3)

**Goal**: Dynamic labels, survey symbol library, project templates, plugin symbols

**Independent Test**: Label point layer at multiple zooms; apply symbol; create project from cadastre template

### Implementation for User Story 11

- [ ] T146 [P] [US11] Implement `LabelEngine` rule evaluator in `packages/survey-map/src/label-controller.ts`
- [ ] T147 [US11] Sync label rules to MapLibre symbol layers in `packages/survey-map/src/label-controller.ts`
- [ ] T148 [P] [US11] Create `label-rules-panel.tsx` in `apps/geolibre-survey/src/modules/labels/label-rules-panel.tsx`
- [ ] T149 [P] [US11] Implement symbol registry in `packages/survey-core/src/symbols/symbol-registry.ts`
- [ ] T150 [P] [US11] Create `symbol-library-panel.tsx` in `apps/geolibre-survey/src/modules/symbols/symbol-library-panel.tsx`
- [ ] T151 [US11] Implement point symbol placement with rotation/scale in `apps/geolibre-survey/src/modules/symbols/symbol-library-panel.tsx`
- [ ] T152 [P] [US11] Ship built-in templates (cadastre, planning, engineering) in `packages/survey-core/src/templates/builtin-templates.ts`
- [ ] T153 [P] [US11] Create `template-picker.tsx` in `apps/geolibre-survey/src/modules/templates/template-picker.tsx`
- [ ] T154 [US11] Support save/load custom templates in `packages/survey-core/src/templates/template-store.ts`
- [ ] T155 [US11] Register plugin symbol contributions in `packages/survey-plugins/src/plugin-host.ts`

**Checkpoint**: User Story 11 independently testable — labels, symbols, templates

---

## Phase 14: User Story 12 — Prepare DWG and Future Data Pipelines (Priority: P3)

**Goal**: DWG adapter registry (stub + test); LiDAR/COG interface stubs; WASM bridge extension

**Independent Test**: Attempt DWG import → adapter message; ping LiDAR stub returns `{ status: "stub" }`

### Implementation for User Story 12

- [ ] T156 [P] [US12] Define `DwgAdapter` interface in `packages/survey-cad/src/dwg/adapter-contract.ts`
- [ ] T157 [P] [US12] Implement `DwgAdapterRegistry` in `packages/survey-cad/src/dwg/adapter-registry.ts`
- [ ] T158 [US12] Implement `stub-adapter` returning `DWG_ADAPTER_NOT_CONFIGURED` in `packages/survey-cad/src/dwg/stub-adapter.ts`
- [ ] T159 [US12] Implement `test-adapter` in-memory fixture in `packages/survey-cad/src/dwg/test-adapter.ts`
- [ ] T160 [US12] Route DWG import/export through registry in `apps/geolibre-survey/src/modules/import/add-data-menu.tsx`
- [ ] T161 [P] [US12] Define `PointCloudLayerStub` and `RasterServiceStub` in `packages/survey-core/src/interfaces/stubs.ts`
- [ ] T162 [US12] Show LiDAR/COG menu entries as Phase 5 stubs in `apps/geolibre-survey/src/modules/import/add-data-menu.tsx`
- [ ] T163 [US12] Extend `WasmBridge.ping()` for cogo/topology/cad backends in `packages/survey-wasm/src/bridge.ts`
- [ ] T164 [US12] Add DWG adapter plugin manifest extension in `packages/survey-plugins/src/types.ts`
- [ ] T165 [US12] Document cloud adapter consent flow in `packages/survey-cad/src/dwg/adapter-contract.ts`

**Checkpoint**: User Story 12 independently testable — DWG routing + stubs

---

## Phase 15: Polish & Cross-Cutting Concerns

**Purpose**: Tests (FR-200), i18n, e2e, CI, quickstart validation

- [ ] T166 [P] Add `cad.*`, `cogo.*`, `parcel.*`, `snap.*`, `print.*`, `report.*` keys to `apps/geolibre-survey/src/i18n/locales/en.json`
- [ ] T167 [P] Sync Vietnamese translations in `apps/geolibre-survey/src/i18n/locales/vi.json`
- [ ] T168 [P] Unit tests for DXF entity mapper in `tests/survey/cad/entity-mapper.test.ts`
- [ ] T169 [P] Unit tests for DXF round-trip in `tests/survey/cad/dxf-roundtrip.test.ts`
- [ ] T170 [P] Unit tests for COGO reference vectors in `tests/survey/cogo/cogo-engine.test.ts`
- [ ] T171 [P] Unit tests for topology validate/repair in `tests/survey/topology/topology-engine.test.ts`
- [ ] T172 [P] Unit tests for snap hit test in `tests/survey/snap/snap-engine.test.ts`
- [ ] T173 [P] Unit tests for parcel split area conservation in `tests/survey/parcel/parcel-editor.test.ts`
- [ ] T174 [P] Unit tests for report coordinate table in `tests/survey/reports/report-engine.test.ts`
- [ ] T175 Create Playwright e2e `e2e/survey/cad-cogo.spec.ts` covering DXF import and COGO workspace smoke
- [ ] T176 Add `test:survey` script coverage for new packages in root `package.json`
- [ ] T177 Run `npm run build:survey` and fix type errors across new packages
- [ ] T178 Validate `specs/004-cad-cogo-survey/quickstart.md` manual smoke checklist

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS all user stories**
- **User Stories (Phases 3–14)**: Depend on Foundational
- **Polish (Phase 15)**: Depends on desired user stories complete

### User Story Dependencies

| Story | Priority | Depends on | Notes |
|-------|----------|------------|-------|
| US1 DXF import | P1 | Foundational | MVP |
| US2 DXF export | P1 | US1 (layer metadata) | Can start after T050 |
| US3 COGO | P1 | Foundational | Independent |
| US4 Measure | P1 | Foundational, GeometryEngine | Independent |
| US6 Topology | P2 | Foundational | **Before US5** |
| US7 Snap+edit | P2 | Foundational, spatial index | **Before US5** |
| US5 Parcel | P2 | US6, US7 | Topology + snap integration |
| US8 CAD layers | P2 | US1 | CAD metadata from import |
| US9 Print | P3 | US1, map | Independent after map |
| US10 Reports | P3 | US3, US4 | COGO + measure data |
| US11 Labels/symbols | P3 | US1, US8 | Layer styles |
| US12 DWG+stubs | P3 | US1 | Adapter on CAD package |

### Parallel Opportunities

- **Phase 1**: T002–T007, T011–T017 all parallel after T001
- **Phase 2**: T020–T025, T029–T031, T035–T036 parallel
- **US1**: T041–T044 parallel before T045
- **US3**: T063–T068 parallel before T069
- **US6/US7**: Can run in parallel by different developers before US5
- **Polish**: T166–T174 all parallel

### Parallel Example: User Story 1

```bash
# Parser pipeline in parallel:
T041 parser.ts
T042 entity-mapper.ts
T043 style-extractor.ts
T044 block-expander.ts
# Then sequential: T045 → T046 → T047
```

### Parallel Example: User Story 3

```bash
T063 basic.ts
T064 traverse.ts
T065 resection.ts
T066 intersection.ts
T067 curves.ts
T068 offset.ts
# Then T069 CogoEngine orchestrator
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T018)
2. Complete Phase 2: Foundational (T019–T040)
3. Complete Phase 3: User Story 1 (T041–T053)
4. **STOP and VALIDATE**: Import `mixed-entities-r2000.dxf`; verify layers and symbology
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → CAD/COGO infrastructure ready
2. US1 → DXF import (MVP)
3. US2 → DXF export (round-trip)
4. US3 + US4 → COGO + measure tools
5. US6 + US7 → Topology + snap/edit
6. US5 → Parcel editor
7. US8 → CAD layer manager
8. US9 + US10 + US11 → Print, reports, labels/symbols
9. US12 → DWG adapters + Phase 5 stubs
10. Polish → tests, i18n, e2e, CI

### Parallel Team Strategy

| Developer | Stories after Foundational |
|-----------|---------------------------|
| A | US1 → US2 → US8 (CAD path) |
| B | US3 → US10 (COGO + reports) |
| C | US6 → US5 (topology + parcel) |
| D | US7 → US4 (snap/edit + measure) |
| E | US9 → US11 → US12 → Polish |

---

## Notes

- Total tasks: **178** (T001–T178)
- MVP scope: **Phases 1–3** (T001–T053) = **53 tasks**
- US6/US7 execute before US5 despite spec numbering — topology and snap are prerequisites for parcel editing (FR-061)
- All CAD/COGO/topology parsers MUST stay in `apps/geolibre-survey/src/workers/`
- DXF export replaces Phase 3 stub in `@survey/export` — do not duplicate export wizard
- LiDAR/COG/terrain/BIM: interfaces only per FR-210
- Schema **1.3.0** required before persisting CAD layer states or print layouts
