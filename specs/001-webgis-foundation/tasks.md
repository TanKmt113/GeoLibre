---
description: "Task list for WebGIS Foundation Platform (Phase 1)"
---

# Tasks: WebGIS Foundation Platform (Phase 1)

**Input**: Design documents from `/specs/001-webgis-foundation/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not explicitly requested in spec — test tasks deferred to Polish phase (contract + e2e smoke only).

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label ([US1]–[US7])
- Every task includes an exact file path

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold monorepo packages and app shell

- [x] T001 Create `apps/geolibre-survey/package.json` with React 19, Vite, React Router, TanStack Query, Tailwind, and workspace deps on `@survey/*`
- [x] T002 [P] Create `packages/survey-core/package.json` exporting `./src/index.ts`
- [x] T003 [P] Create `packages/survey-ui/package.json` with Tailwind peer deps
- [x] T004 [P] Create `packages/survey-map/package.json` with maplibre-gl and deck.gl deps
- [x] T005 [P] Create `packages/survey-workers/package.json` as worker manager package
- [x] T006 [P] Create `packages/survey-wasm/package.json` as WASM bridge package
- [x] T007 [P] Create `packages/survey-plugins/package.json` as plugin registry package
- [x] T008 Add `dev:survey`, `build:survey`, `test:survey` scripts to root `package.json`
- [x] T009 Create `apps/geolibre-survey/vite.config.ts` with `@survey/*` aliases and worker bundle support
- [x] T010 [P] Create `apps/geolibre-survey/tailwind.config.ts` and `apps/geolibre-survey/src/index.css`
- [x] T011 [P] Create `apps/geolibre-survey/tsconfig.json` and `tsconfig.app.json` with project references to packages
- [x] T012 [P] Create TypeScript `tsconfig.json` for each package under `packages/survey-*/tsconfig.json`
- [x] T013 Create `apps/geolibre-survey/index.html` and `apps/geolibre-survey/src/main.tsx` bootstrap entry
- [x] T014 Create placeholder `apps/geolibre-survey/wasm/.gitkeep` for future Rust artifacts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core frameworks ALL user stories depend on — MUST complete before user story phases

**⚠️ CRITICAL**: No user story work until this phase is complete

- [x] T015 Define shared domain types (`LayerNode`, `LayerType`, `MapViewState`, `DockLayout`) in `packages/survey-core/src/types/index.ts`
- [x] T016 [P] Define `AppSettings` and `ProjectSettings` types in `packages/survey-core/src/types/settings.ts`
- [x] T017 [P] Define `SurveyEventMap` and event payload types in `packages/survey-core/src/events/types.ts`
- [x] T018 Implement typed `EventBus` per contract in `packages/survey-core/src/events/event-bus.ts`
- [x] T019 Implement `SurveyCommand` interface and `CommandBus` per contract in `packages/survey-core/src/commands/command-bus.ts`
- [x] T020 [P] Implement categorized loggers in `packages/survey-core/src/logging/logger.ts`
- [x] T021 Implement `useAppStore` Zustand slice with theme/language/logging prefs in `packages/survey-core/src/store/app-store.ts`
- [x] T022 Implement `useProjectStore` Zustand slice for layers and mapView in `packages/survey-core/src/store/project-store.ts`
- [x] T023 Implement `SettingsRepository` for `geolibre-survey:v1:settings` in `packages/survey-core/src/project/settings-repository.ts`
- [x] T024 Implement `ProjectRepository` for project index and blobs in `packages/survey-core/src/project/project-repository.ts`
- [x] T025 Export public API from `packages/survey-core/src/index.ts`
- [x] T026 [P] Create CSS design tokens (light/dark/system) in `packages/survey-ui/src/tokens.css`
- [x] T027 [P] Implement `Button` component in `packages/survey-ui/src/components/button.tsx`
- [x] T028 [P] Implement `Panel` component in `packages/survey-ui/src/components/panel.tsx`
- [x] T029 [P] Implement `Toolbar` component in `packages/survey-ui/src/components/toolbar.tsx`
- [x] T030 Export components from `packages/survey-ui/src/index.ts`
- [x] T031 Implement `WorkerManager` skeleton per contract in `packages/survey-workers/src/worker-manager.ts`
- [x] T032 [P] Implement WASM `WasmLoader` stub in `packages/survey-wasm/src/loader.ts`
- [x] T033 [P] Implement WASM `WasmBridge` stub in `packages/survey-wasm/src/bridge.ts`
- [x] T034 [P] Add future engine stub interfaces in `packages/survey-core/src/interfaces/engines.ts`
- [x] T035 Implement `PluginRegistry` skeleton in `packages/survey-plugins/src/plugin-registry.ts`
- [x] T036 Export plugin types from `packages/survey-plugins/src/types.ts`
- [x] T037 Create React providers wiring stores, QueryClient, EventBus, CommandBus in `apps/geolibre-survey/src/core/providers.tsx`
- [x] T038 Create React Router route table in `apps/geolibre-survey/src/core/routes.tsx`
- [x] T039 Create root `App` shell with outlet in `apps/geolibre-survey/src/core/app.tsx`
- [x] T040 Create minimal `WorkspaceShell` placeholder (map slot only) in `apps/geolibre-survey/src/modules/layout/workspace-shell.tsx`

**Checkpoint**: Foundation ready — user story implementation can begin

---

## Phase 3: User Story 1 — Open Map Workspace and Navigate (Priority: P1) 🎯 MVP

**Goal**: Interactive MapLibre canvas with navigation controls, compass, scale, FPS overlay, theme support, 2D mode with 3D hooks

**Independent Test**: Launch app at `/workspace/:id`; pan/zoom work; navigation controls respond; theme toggles; status-ready map view state updates

### Implementation for User Story 1

- [x] T041 [P] [US1] Implement `MapController` lifecycle wrapper in `packages/survey-map/src/map-controller.ts`
- [x] T042 [P] [US1] Implement compass control in `packages/survey-map/src/controls/compass-control.ts`
- [x] T043 [P] [US1] Implement FPS diagnostic overlay in `packages/survey-map/src/controls/fps-overlay.ts`
- [x] T044 [P] [US1] Implement deck.gl 3D readiness stub in `packages/survey-map/src/deck-bridge.ts`
- [x] T045 [US1] Export map package API from `packages/survey-map/src/index.ts`
- [x] T046 [US1] Create `MapCanvas` React component in `apps/geolibre-survey/src/modules/map/map-canvas.tsx`
- [x] T047 [US1] Create `MapControls` bar (zoom, scale) in `apps/geolibre-survey/src/modules/map/map-controls.tsx`
- [x] T048 [US1] Wire map `moveend` to `project-store` and publish `map.moved` in `apps/geolibre-survey/src/modules/map/use-map-sync.ts`
- [x] T049 [US1] Integrate `MapCanvas` into `apps/geolibre-survey/src/modules/layout/workspace-shell.tsx`
- [x] T050 [US1] Apply theme tokens to map chrome in `apps/geolibre-survey/src/modules/map/map-theme.css`
- [x] T051 [US1] Add default basemap style URL constant in `packages/survey-map/src/basemaps.ts`

**Checkpoint**: User Story 1 independently testable — navigable map in workspace

---

## Phase 4: User Story 2 — Manage Layers in the Layer Panel (Priority: P1)

**Goal**: Full layer tree UI with add/remove/rename/reorder/visibility/opacity for all layer types (placeholder data)

**Independent Test**: Add layers of each type, drag reorder, toggle visibility/opacity, rename — all reflected in store without file import

### Implementation for User Story 2

- [x] T052 [P] [US2] Implement layer tree helpers (reorder, nest, validate) in `packages/survey-core/src/layer/layer-tree.ts`
- [x] T053 [P] [US2] Implement `layer.add` command in `packages/survey-core/src/commands/layer/add-layer.ts`
- [x] T054 [P] [US2] Implement `layer.delete` command in `packages/survey-core/src/commands/layer/delete-layer.ts`
- [x] T055 [P] [US2] Implement `layer.rename` command in `packages/survey-core/src/commands/layer/rename-layer.ts`
- [x] T056 [P] [US2] Implement `layer.reorder` command in `packages/survey-core/src/commands/layer/reorder-layer.ts`
- [x] T057 [P] [US2] Implement `layer.setVisibility` command in `packages/survey-core/src/commands/layer/set-visibility.ts`
- [x] T058 [P] [US2] Implement `layer.setOpacity` command in `packages/survey-core/src/commands/layer/set-opacity.ts`
- [x] T059 [US2] Register built-in layer commands in `packages/survey-core/src/commands/register-commands.ts`
- [x] T060 [P] [US2] Implement `LayerTreeItem` row component in `apps/geolibre-survey/src/modules/layer/layer-tree-item.tsx`
- [x] T061 [P] [US2] Implement opacity slider sub-component in `apps/geolibre-survey/src/modules/layer/layer-opacity-slider.tsx`
- [x] T062 [US2] Implement `LayerPanel` with dnd-kit drag-and-drop in `apps/geolibre-survey/src/modules/layer/layer-panel.tsx`
- [x] T063 [US2] Implement add-layer menu (basemap/vector/raster/temporary/group) in `apps/geolibre-survey/src/modules/layer/add-layer-menu.tsx`
- [x] T064 [US2] Wire layer selection to project store in `apps/geolibre-survey/src/modules/layer/use-layer-selection.ts`
- [x] T065 [US2] Mount `LayerPanel` in left sidebar slot of `apps/geolibre-survey/src/modules/layout/workspace-shell.tsx`

**Checkpoint**: User Stories 1 AND 2 work together — map + layer tree

---

## Phase 5: User Story 3 — Desktop GIS Layout with Dockable Panels (Priority: P2)

**Goal**: ArcGIS/QGIS-style layout with resizable, collapsible, draggable dock panels and property inspector

**Independent Test**: Resize/collapse/drag each panel; map reflows; status bar shows cursor coords; property panel shows selected layer

### Implementation for User Story 3

- [x] T066 [P] [US3] Implement `Dock` layout wrapper with react-resizable-panels in `packages/survey-ui/src/components/dock.tsx`
- [x] T067 [P] [US3] Implement `StatusBar` component in `packages/survey-ui/src/components/status-bar.tsx`
- [x] T068 [P] [US3] Implement `Inspector` property panel shell in `packages/survey-ui/src/components/inspector.tsx`
- [x] T069 [P] [US3] Implement `FloatingWindow` component in `packages/survey-ui/src/components/floating-window.tsx`
- [x] T070 [US3] Implement dock drag zones with dnd-kit in `apps/geolibre-survey/src/modules/layout/dock-manager.tsx`
- [x] T071 [US3] Replace `workspace-shell.tsx` with full GIS layout (left/top/map/right/bottom) in `apps/geolibre-survey/src/modules/layout/gis-layout.tsx`
- [x] T072 [US3] Implement top `Toolbar` module in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`
- [x] T073 [US3] Implement `StatusBar` module showing pointer coords in `apps/geolibre-survey/src/modules/layout/status-bar.tsx`
- [x] T074 [US3] Implement `PropertyPanel` showing selected layer metadata in `apps/geolibre-survey/src/modules/layout/property-panel.tsx`
- [x] T075 [US3] Persist `DockLayout` to project store in `apps/geolibre-survey/src/modules/layout/use-dock-layout.ts`
- [x] T076 [US3] Handle viewport below 1280×720 degrade mode in `apps/geolibre-survey/src/modules/layout/use-viewport-guard.ts`

**Checkpoint**: Professional desktop GIS layout complete

---

## Phase 6: User Story 4 — Create, Open, and Save Projects Locally (Priority: P2)

**Goal**: Project gallery, create/open/close/save with localStorage persistence

**Independent Test**: Create project, modify layers, reload browser, open project — state restored

### Implementation for User Story 4

- [x] T077 [P] [US4] Implement project serialization/deserialization in `packages/survey-core/src/project/project-serializer.ts`
- [x] T078 [P] [US4] Implement schema version check and `StorageQuotaError` in `packages/survey-core/src/project/project-errors.ts`
- [x] T079 [US4] Implement `project.rename` and `project.updateSettings` commands in `packages/survey-core/src/commands/project/`
- [x] T080 [US4] Create project gallery page in `apps/geolibre-survey/src/modules/project/project-gallery.tsx`
- [x] T081 [US4] Create new-project dialog in `apps/geolibre-survey/src/modules/project/create-project-dialog.tsx`
- [x] T082 [US4] Implement open/close/save actions in `apps/geolibre-survey/src/modules/project/use-project-actions.ts`
- [x] T083 [US4] Wire auto-save debounce in `apps/geolibre-survey/src/modules/project/use-auto-save.ts`
- [x] T084 [US4] Add `/` and `/workspace/:projectId` routes in `apps/geolibre-survey/src/core/routes.tsx`
- [x] T085 [US4] Load project into stores on workspace mount in `apps/geolibre-survey/src/modules/project/use-load-project.ts`

**Checkpoint**: Projects persist across browser sessions

---

## Phase 7: User Story 5 — Execute Actions via Commands with Undo/Redo (Priority: P3)

**Goal**: Undo/redo for layer/project mutations; plugin command registration pathway

**Independent Test**: Delete layer → undo → redo; plugin custom command executes via CommandBus

### Implementation for User Story 5

- [x] T086 [US5] Integrate Zustand temporal middleware for undo/redo stacks in `packages/survey-core/src/commands/undo-store.ts`
- [x] T087 [US5] Wire CommandBus undo/redo to temporal store in `packages/survey-core/src/commands/command-bus.ts`
- [x] T088 [US5] Add undo/redo toolbar buttons in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`
- [x] T089 [US5] Add keyboard shortcuts Ctrl+Z / Ctrl+Shift+Z in `apps/geolibre-survey/src/shared/hooks/use-undo-shortcuts.ts`
- [x] T090 [US5] Guard empty undo/redo stack (no-op) in `packages/survey-core/src/commands/command-bus.ts`
- [x] T091 [US5] Expose `registerCommand` on plugin context in `packages/survey-plugins/src/plugin-registry.ts`

**Checkpoint**: All mutations reversible; plugin commands supported

---

## Phase 8: User Story 6 — Notifications and Background Work (Priority: P3)

**Goal**: Toast, progress, worker progress, and task queue UI for stub workers

**Independent Test**: Run stub raster job; toast on save; task queue lists pending/running/completed

### Implementation for User Story 6

- [x] T092 [P] [US6] Implement stub workers in `packages/survey-workers/src/workers/coordinate.worker.ts`
- [x] T093 [P] [US6] Implement stub workers in `packages/survey-workers/src/workers/duckdb.worker.ts`
- [x] T094 [P] [US6] Implement stub workers in `packages/survey-workers/src/workers/cad.worker.ts`
- [x] T095 [P] [US6] Implement stub workers in `packages/survey-workers/src/workers/lidar.worker.ts`
- [x] T096 [P] [US6] Implement stub workers in `packages/survey-workers/src/workers/raster.worker.ts`
- [x] T097 [US6] Wire WorkerManager events to EventBus in `packages/survey-workers/src/worker-manager.ts`
- [x] T098 [P] [US6] Implement `Toast` component in `packages/survey-ui/src/components/toast.tsx`
- [x] T099 [P] [US6] Implement `LoadingOverlay` in `packages/survey-ui/src/components/loading-overlay.tsx`
- [x] T100 [US6] Implement notification store in `packages/survey-core/src/store/notification-store.ts`
- [x] T101 [US6] Create toast provider in `apps/geolibre-survey/src/modules/notifications/toast-provider.tsx`
- [x] T102 [US6] Create task queue panel in `apps/geolibre-survey/src/modules/notifications/task-queue-panel.tsx`
- [x] T103 [US6] Add TanStack Query hooks for worker job polling in `apps/geolibre-survey/src/modules/notifications/use-worker-jobs.ts`
- [x] T104 [US6] Add dev menu action to run stub raster job in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`

**Checkpoint**: Background work visible without blocking map interaction

---

## Phase 9: User Story 7 — Configure Application and Map Settings (Priority: P3)

**Goal**: Settings UI for theme, language, map defaults, performance, logging, VN-2000 placeholder

**Independent Test**: Change each setting category, reload, values persist; language switches UI strings

### Implementation for User Story 7

- [x] T105 [P] [US7] Create Vietnamese catalog in `apps/geolibre-survey/src/i18n/locales/vi.json`
- [x] T106 [P] [US7] Create English catalog in `apps/geolibre-survey/src/i18n/locales/en.json`
- [x] T107 [US7] Configure react-i18next in `apps/geolibre-survey/src/i18n/index.ts`
- [x] T108 [US7] Implement theme switcher (light/dark/system) in `apps/geolibre-survey/src/modules/settings/theme-switcher.tsx`
- [x] T109 [US7] Implement settings dialog in `apps/geolibre-survey/src/modules/settings/settings-dialog.tsx`
- [x] T110 [US7] Implement map defaults panel in `apps/geolibre-survey/src/modules/settings/map-settings-panel.tsx`
- [x] T111 [US7] Implement performance/logging toggles in `apps/geolibre-survey/src/modules/settings/performance-panel.tsx`
- [x] T112 [US7] Add coordinate system placeholder (VN-2000 disabled) in `apps/geolibre-survey/src/modules/settings/coordinate-panel.tsx`
- [x] T113 [US7] Wire settings persistence to `SettingsRepository` in `apps/geolibre-survey/src/modules/settings/use-settings.ts`

**Checkpoint**: All settings categories functional and persistent

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Plugin reference, shared UI completion, tests, CI, documentation validation

- [x] T114 [P] Implement `Dialog` in `packages/survey-ui/src/components/dialog.tsx`
- [x] T115 [P] Implement `ContextMenu` in `packages/survey-ui/src/components/context-menu.tsx`
- [x] T116 [P] Implement `DockPanel` collapse/expand in `packages/survey-ui/src/components/dock-panel.tsx`
- [x] T117 Create reference plugin in `apps/geolibre-survey/src/plugins/hello-survey/index.ts`
- [x] T118 Register hello-survey at bootstrap in `apps/geolibre-survey/src/core/register-plugins.ts`
- [x] T119 [P] Unit test EventBus in `tests/survey/event-bus.test.ts`
- [x] T120 [P] Unit test CommandBus undo/redo in `tests/survey/command-bus.test.ts`
- [x] T121 [P] Unit test ProjectRepository in `tests/survey/project-repository.test.ts`
- [x] T122 E2E smoke test project create + layer add in `e2e/survey/foundation.spec.ts`
- [x] T123 E2E smoke test plugin toolbar button in `e2e/survey/plugin.spec.ts`
- [x] T124 Add survey jobs to root `npm run ci` in `package.json`
- [x] T125 Validate quickstart commands and update `specs/001-webgis-foundation/quickstart.md` if ports differ

---

## Dependencies & Execution Order

### Phase Dependencies

| Phase | Depends on | Blocks |
|-------|------------|--------|
| 1 Setup | — | Phase 2 |
| 2 Foundational | Phase 1 | All user stories |
| 3 US1 Map | Phase 2 | — |
| 4 US2 Layer | Phase 2, US1 shell | — |
| 5 US3 Layout | Phase 2, US1–US2 | US4 dock persist |
| 6 US4 Project | Phase 2, US2 | — |
| 7 US5 Commands UI | US2 commands | — |
| 8 US6 Notifications | Phase 2 workers | — |
| 9 US7 Settings | Phase 2 app store | — |
| 10 Polish | All desired stories | — |

### User Story Dependencies

| Story | Priority | Can start after | Depends on stories |
|-------|----------|-----------------|-------------------|
| US1 Map | P1 | Phase 2 | — |
| US2 Layer | P1 | Phase 2 | US1 (map slot; soft) |
| US3 Layout | P2 | Phase 2 | US1, US2 (panel content) |
| US4 Project | P2 | Phase 2 | US2 (layer state to persist) |
| US5 Undo/Redo | P3 | US2 | — |
| US6 Notifications | P3 | Phase 2 | — |
| US7 Settings | P3 | Phase 2 | — |

### Parallel Opportunities

**Phase 1**: T002–T007, T010–T012 in parallel  
**Phase 2**: T016–T017, T020, T026–T029, T032–T034 in parallel  
**US1**: T041–T044 in parallel  
**US2**: T052–T058, T060–T061 in parallel  
**US3**: T066–T069 in parallel  
**US6**: T092–T096, T098–T099 in parallel  
**US7**: T105–T106 in parallel  
**Polish**: T114–T116, T119–T121 in parallel  

### Parallel Example: User Story 2

```bash
# Layer commands in parallel (different files):
T053 packages/survey-core/src/commands/layer/add-layer.ts
T054 packages/survey-core/src/commands/layer/delete-layer.ts
T055 packages/survey-core/src/commands/layer/rename-layer.ts
T056 packages/survey-core/src/commands/layer/reorder-layer.ts
T057 packages/survey-core/src/commands/layer/set-visibility.ts
T058 packages/survey-core/src/commands/layer/set-opacity.ts
```

### Parallel Example: User Story 6

```bash
# Stub workers in parallel:
T092 packages/survey-workers/src/workers/coordinate.worker.ts
T093 packages/survey-workers/src/workers/duckdb.worker.ts
T094 packages/survey-workers/src/workers/cad.worker.ts
T095 packages/survey-workers/src/workers/lidar.worker.ts
T096 packages/survey-workers/src/workers/raster.worker.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T014)
2. Complete Phase 2: Foundational (T015–T040)
3. Complete Phase 3: User Story 1 (T041–T051)
4. **STOP and VALIDATE**: Map pan/zoom, controls, theme — demo MVP

### Incremental Delivery

1. Setup + Foundational → framework ready  
2. US1 → navigable map (MVP)  
3. US2 → layer tree (core GIS UX)  
4. US3 → desktop layout  
5. US4 → project persistence  
6. US5–US7 → undo, notifications, settings  
7. Polish → plugin proof, tests, CI  

### Suggested MVP Scope

**Phases 1–3 only** (T001–T051): ~51 tasks — delivers interactive map in minimal shell.

**Production foundation target**: All phases T001–T125.

---

## Notes

- Total tasks: **125**
- Do not implement CAD, COGO, coordinate conversion, backend, or auth (FR-037)
- All layer mutations MUST go through CommandBus (not direct store writes from UI)
- Use logger wrapper — no raw `console.log` in production paths
- Commit after each phase checkpoint on branch `001-webgis-foundation`
