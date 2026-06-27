---
description: "Task list for 3D Terrain, LiDAR, COG & Photogrammetry Platform (Phase 5)"
---

# Tasks: 3D Terrain, LiDAR, COG & Photogrammetry Platform (Phase 5)

**Input**: Design documents from `/specs/005-3d-terrain-lidar/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: SC-010 regression + engine unit tests in Polish phase; e2e smoke in `e2e/survey/3d-terrain-lidar.spec.ts`

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label ([US1]–[US11])
- Every task includes an exact file path

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold new packages, dependencies, sample data, workspace wiring

- [x] T001 Create `packages/survey-scene/package.json` with workspace name `@survey/scene` and exports `./src/index.ts`
- [x] T002 [P] Create `packages/survey-lidar/package.json` with workspace name `@survey/lidar` and exports `./src/index.ts`
- [x] T003 [P] Create `packages/survey-terrain/package.json` with workspace name `@survey/terrain` and exports `./src/index.ts`
- [x] T004 [P] Create `packages/survey-raster/package.json` with workspace name `@survey/raster` and exports `./src/index.ts`
- [x] T005 [P] Create `packages/survey-tiles/package.json` with workspace name `@survey/tiles` and exports `./src/index.ts`
- [x] T006 [P] Create `packages/survey-cache/package.json` with workspace name `@survey/cache` and exports `./src/index.ts`
- [x] T007 [P] Create `packages/survey-gpu/package.json` with workspace name `@survey/gpu` and exports `./src/index.ts`
- [x] T008 [P] Create `packages/survey-photogrammetry/package.json` with workspace name `@survey/photogrammetry` and exports `./src/index.ts`
- [x] T009 [P] Create `packages/survey-measure3d/package.json` with workspace name `@survey/measure3d` and exports `./src/index.ts`
- [x] T010 [P] Create `tsconfig.json` for each new Phase 5 package extending root TypeScript config
- [x] T011 Add Phase 5 dependencies to root `package.json`: `geotiff`, `@loaders.gl/las`, `copc`, `laz-perf` and extend `@deck.gl/*` in `packages/survey-map/package.json`
- [x] T012 Add Vite aliases for all nine new `@survey/*` packages in `apps/geolibre-survey/vite.config.ts`
- [x] T013 [P] Create `sample-data/survey/lidar/synthetic-points.las` small fixture (≥10k points)
- [x] T014 [P] Create `sample-data/survey/lidar/copc-manifest.json` pointing to public COPC test URL
- [x] T015 [P] Create `sample-data/survey/raster/sample-cog.tif` multispectral COG fixture (&lt;50 MB)
- [x] T016 [P] Create `sample-data/survey/terrain/sample-dem.tif` and `sample-data/survey/terrain/reference-profile.json`
- [x] T017 [P] Create `sample-data/survey/photogrammetry/flight-mission.geojson` with flight lines and camera stations
- [x] T018 Bump `PROJECT_SCHEMA_VERSION` to `1.4.0` in `packages/survey-core/src/types/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 3D domain types, worker protocols, stores, deck overlay skeleton, tile/cache/gpu skeleton — MUST complete before user stories

**⚠️ CRITICAL**: No user story work until this phase is complete

- [x] T019 Define scene types (`ViewMode`, `CameraState`, `CameraBookmark`, `SceneConfig`) in `packages/survey-scene/src/types.ts`
- [x] T020 [P] Define LiDAR types (`PointCloudDataset`, `PointCloudNode`, `PointAttributeFlags`) in `packages/survey-lidar/src/types.ts`
- [x] T021 [P] Define terrain types (`TerrainModel`, `TerrainDerivative`, `ProfileSample`) in `packages/survey-terrain/src/types.ts`
- [x] T022 [P] Define raster types (`COGSource`, `RasterBandMeta`, `RasterAnalysisRecipe`) in `packages/survey-raster/src/types.ts`
- [x] T023 [P] Define tile/cache types (`TileRequest`, `CacheEntry`, `TileKey`) in `packages/survey-tiles/src/types.ts` and `packages/survey-cache/src/types.ts`
- [x] T024 [P] Define measure3d types (`Measure3DTool`, `Measurement3D`, `VolumeRequest`) in `packages/survey-measure3d/src/types.ts`
- [x] T025 [P] Define photogrammetry types (`PhotogrammetryMission`, `CameraStation`) in `packages/survey-photogrammetry/src/types.ts`
- [x] T026 Extend `LayerType` and `Layer3DMetadata` per data-model in `packages/survey-core/src/types/index.ts`
- [x] T027 Extend `WorkerType` with `lidar`, `raster`, `terrain`, `terrain-analysis` in `packages/survey-core/src/types/index.ts`
- [x] T028 Extend `SurveyEventMap` with `scene.*`, `lidar.*`, `terrain.*`, `raster.*`, `measure3d.*` in `packages/survey-core/src/events/types.ts`
- [x] T029 Implement `useSceneStore` in `packages/survey-core/src/store/scene-store.ts`
- [x] T030 [P] Implement `useLidarStore` in `packages/survey-core/src/store/lidar-store.ts`
- [x] T031 [P] Implement `useTerrainStore` in `packages/survey-core/src/store/terrain-store.ts`
- [x] T032 [P] Implement `useRasterAnalysisStore` in `packages/survey-core/src/store/raster-analysis-store.ts`
- [x] T033 Implement schema `1.3.0` → `1.4.0` migration in `packages/survey-core/src/project/project-serializer.ts`
- [x] T034 Replace Phase 4 stubs with real engine interfaces (`SceneEngine`, `LidarEngine`, `RasterEngine`, `TerrainEngine`) in `packages/survey-core/src/interfaces/engines.ts`
- [x] T035 Deprecate stub exports in `packages/survey-core/src/interfaces/stubs.ts` with migration re-exports to new engines
- [x] T036 Define lidar worker protocol per `contracts/lidar-engine.md` in `packages/survey-workers/src/lidar-protocol.ts`
- [x] T037 [P] Define raster worker protocol in `packages/survey-workers/src/raster-protocol.ts`
- [x] T038 [P] Define terrain worker protocol in `packages/survey-workers/src/terrain-protocol.ts`
- [x] T039 [P] Define terrain-analysis worker protocol in `packages/survey-workers/src/terrain-analysis-protocol.ts`
- [x] T040 Export new protocols from `packages/survey-workers/src/index.ts`
- [x] T041 Extend `WasmModuleId` with `lidar`, `raster`, `terrain`, `mesh`, `contour`, `volume` in `packages/survey-wasm/src/loader.ts`
- [x] T042 Implement `DeckOverlayController` replacing stub in `packages/survey-map/src/deck-overlay.ts` per `contracts/deck-layer-plugin.md`
- [x] T043 [P] Implement `DeckLayerPlugin` registry in `packages/survey-plugins/src/deck-layer-registry.ts`
- [x] T044 [P] Implement `CacheManager` skeleton (memory LRU) in `packages/survey-cache/src/cache-manager.ts`
- [x] T045 [P] Implement `TileScheduler` skeleton in `packages/survey-tiles/src/tile-scheduler.ts`
- [x] T046 [P] Implement `GpuResourceManager` skeleton in `packages/survey-gpu/src/gpu-resource-manager.ts`
- [x] T047 Add worker bundle entries for lidar/raster/terrain/terrain-analysis in `apps/geolibre-survey/src/workers/processing-bundles.ts`
- [x] T048 Register Phase 5 engine skeletons in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: Foundation ready — user story implementation can begin

---

## Phase 3: User Story 1 — Switch Between 2D, 2.5D, and 3D Views (Priority: P1) 🎯 MVP

**Goal**: Scene engine with view modes, camera bookmarks, lighting/fog, compass integration, 2D↔3D without data loss

**Independent Test**: Load project with vector layers; switch 2D ↔ 3D; restore camera bookmark; verify layer visibility preserved (SC-001)

### Implementation for User Story 1

- [x] T049 [US1] Implement `SceneManager` coordinating MapLibre camera in `packages/survey-scene/src/scene-manager.ts`
- [x] T050 [US1] Implement `setViewMode` transitions (2d / 2.5d / 3d) in `packages/survey-scene/src/scene-manager.ts`
- [x] T051 [P] [US1] Implement camera bookmark CRUD in `packages/survey-scene/src/camera-bookmarks.ts`
- [x] T052 [P] [US1] Implement view presets (top, north, oblique) in `packages/survey-scene/src/view-presets.ts`
- [x] T053 [US1] Implement lighting and fog toggles in `packages/survey-scene/src/scene-lighting.ts`
- [x] T054 [US1] Wire `SceneEngine` facade and publish `scene.modeChanged` events in `packages/survey-scene/src/scene-engine.ts`
- [x] T055 [US1] Integrate scene store with `MapController` pitch/bearing in `packages/survey-map/src/map-controller.ts`
- [x] T056 [P] [US1] Create `scene-toolbar.tsx` view mode toggle in `apps/geolibre-survey/src/modules/scene/scene-toolbar.tsx`
- [x] T057 [P] [US1] Create `camera-bookmarks-panel.tsx` in `apps/geolibre-survey/src/modules/scene/camera-bookmarks-panel.tsx`
- [x] T058 [US1] Add Scene menu to main toolbar in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`
- [x] T059 [US1] Persist `SceneConfig` to project settings on save in `packages/survey-core/src/project/project-serializer.ts`
- [x] T060 [US1] Mount/unmount deck overlay on 3d mode only in `packages/survey-map/src/deck-overlay.ts`
- [x] T061 [US1] Export public API from `packages/survey-scene/src/index.ts`
- [x] T062 [US1] Register `SceneEngine` in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: User Story 1 independently testable — 2D/2.5D/3D switching with bookmarks

---

## Phase 4: User Story 2 — Stream and View Large COG Imagery (Priority: P1)

**Goal**: geotiff.js COG range reads, tile pyramid, cache, progressive display, metadata panel

**Independent Test**: Open `sample-data/survey/raster/sample-cog.tif`; pan/zoom; verify no full-file download and tile cache hit on revisit (SC-002)

### Implementation for User Story 2

- [x] T063 [P] [US2] Implement COG header/overviews reader in `packages/survey-raster/src/cog/reader.ts` using `geotiff`
- [x] T064 [P] [US2] Implement tile bounds calculator for pyramid levels in `packages/survey-raster/src/cog/tile-pyramid.ts`
- [x] T065 [US2] Implement `RasterEngine.open()` and `readTile()` in `packages/survey-raster/src/raster-engine.ts`
- [x] T066 [US2] Wire tile fetch through `TileScheduler` in `packages/survey-tiles/src/tile-loader.ts`
- [x] T067 [US2] Integrate `CacheManager` for raster tiles in `packages/survey-cache/src/cache-manager.ts`
- [x] T068 [US2] Implement `raster.worker.ts` for tile decode in `apps/geolibre-survey/src/workers/raster/raster.worker.ts`
- [x] T069 [P] [US2] Implement deck `BitmapLayer` COG plugin in `packages/survey-plugins/src/deck-plugins/cog-bitmap-layer.ts`
- [x] T070 [US2] Implement `scene-sync-controller` COG layer hook in `packages/survey-map/src/scene-sync-controller.ts`
- [x] T071 [P] [US2] Create `cog-import-dialog.tsx` in `apps/geolibre-survey/src/modules/raster/cog-import-dialog.tsx`
- [x] T072 [P] [US2] Create `cog-metadata-panel.tsx` (bands, no-data, compression) in `apps/geolibre-survey/src/modules/raster/cog-metadata-panel.tsx`
- [x] T073 [US2] Enable Add Data → COG menu (replace Phase 4 stub badge) in `apps/geolibre-survey/src/modules/import/add-data-menu.tsx`
- [x] T074 [US2] Publish `raster.open.progress` and `raster.tile.loaded` events in `packages/survey-raster/src/raster-engine.ts`
- [x] T075 [US2] Handle BigTIFF and HTTP range errors with retry in `packages/survey-raster/src/cog/reader.ts`
- [x] T076 [US2] Export public API from `packages/survey-raster/src/index.ts`

**Checkpoint**: User Story 2 independently testable — COG streaming layer

---

## Phase 5: User Story 3 — Display Terrain from DEM, DTM, and DSM (Priority: P1)

**Goal**: Terrain mesh, hillshade/slope/aspect/contours, elevation query, terrain profile

**Independent Test**: Load `sample-data/survey/terrain/sample-dem.tif`; hillshade mode; elevation query matches `reference-profile.json` (SC-005)

### Implementation for User Story 3

- [x] T077 [P] [US3] Implement DEM GeoTIFF loader in `packages/survey-terrain/src/dem-loader.ts`
- [x] T078 [US3] Implement `TerrainEngine.open()` in `packages/survey-terrain/src/terrain-engine.ts`
- [x] T079 [US3] Implement `terrain.worker.ts` for derivative grids in `apps/geolibre-survey/src/workers/terrain/terrain.worker.ts`
- [x] T080 [P] [US3] Implement hillshade/slope/aspect generators in `packages/survey-terrain/src/derivatives.ts`
- [x] T081 [P] [US3] Implement contour extraction in `packages/survey-terrain/src/contours.ts`
- [x] T082 [US3] Implement bilinear elevation `sampleElevation()` in `packages/survey-terrain/src/elevation-query.ts`
- [x] T083 [US3] Implement terrain profile resampling in `packages/survey-terrain/src/profile.ts`
- [x] T084 [US3] Implement `terrain-mesh-sync.ts` MapLibre raster-dem integration in `packages/survey-map/src/terrain-mesh-sync.ts`
- [x] T085 [P] [US3] Create `terrain-import-dialog.tsx` in `apps/geolibre-survey/src/modules/terrain/terrain-import-dialog.tsx`
- [x] T086 [P] [US3] Create `terrain-derivative-panel.tsx` in `apps/geolibre-survey/src/modules/terrain/terrain-derivative-panel.tsx`
- [x] T087 [US3] Create `terrain-profile-chart.tsx` in `apps/geolibre-survey/src/modules/terrain/terrain-profile-chart.tsx`
- [x] T088 [US3] Wire terrain layer type in layer panel in `apps/geolibre-survey/src/modules/layers/layer-row.tsx`
- [x] T089 [US3] Publish `terrain.profile.completed` events in `packages/survey-terrain/src/terrain-engine.ts`
- [x] T090 [US3] Export public API from `packages/survey-terrain/src/index.ts`

**Checkpoint**: User Story 3 independently testable — DEM visualization and profile

---

## Phase 6: User Story 4 — Visualize Large LiDAR Point Clouds (Priority: P1)

**Goal**: LAS/LAZ/COPC/EPT parse, octree LOD, PointCloudLayer, color-by, EDL, picking, clipping

**Independent Test**: Load `sample-data/survey/lidar/synthetic-points.las` or COPC URL; orbit; color by classification; pick point attributes (SC-003, SC-007)

### Implementation for User Story 4

- [x] T091 [P] [US4] Implement LAS header parser wrapper in `packages/survey-lidar/src/parsers/las-parser.ts`
- [x] T092 [P] [US4] Implement LAZ decompress chunks in `packages/survey-lidar/src/parsers/laz-parser.ts`
- [x] T093 [P] [US4] Implement COPC hierarchy reader in `packages/survey-lidar/src/parsers/copc-reader.ts`
- [x] T094 [P] [US4] Implement EPT manifest tile fetcher in `packages/survey-lidar/src/parsers/ept-reader.ts`
- [x] T095 [US4] Implement octree builder in `packages/survey-lidar/src/octree/octree-builder.ts`
- [x] T096 [US4] Implement `lidar.worker.ts` batch emission in `apps/geolibre-survey/src/workers/lidar/lidar.worker.ts`
- [x] T097 [US4] Implement `LidarEngine.open()` and statistics in `packages/survey-lidar/src/lidar-engine.ts`
- [x] T098 [US4] Implement `PointCloudRenderer` with deck `PointCloudLayer` in `packages/survey-lidar/src/point-cloud-renderer.ts`
- [x] T099 [US4] Implement LOD node selection and frustum culling in `packages/survey-lidar/src/octree/lod-selector.ts`
- [x] T100 [US4] Wire GPU upload queue through `@survey/gpu` in `packages/survey-lidar/src/gpu-upload-queue.ts`
- [x] T101 [P] [US4] Implement ASPRS classification color ramp in `packages/survey-lidar/src/color-modes.ts`
- [x] T102 [US4] Implement point picking and attribute readback in `packages/survey-lidar/src/point-picker.ts`
- [x] T103 [US4] Implement clipping box and section box uniforms in `packages/survey-lidar/src/clipping.ts`
- [x] T104 [US4] Implement EDL toggle in `packages/survey-lidar/src/edl-pass.ts`
- [x] T105 [P] [US4] Create `lidar-import-dialog.tsx` in `apps/geolibre-survey/src/modules/lidar/lidar-import-dialog.tsx`
- [x] T106 [P] [US4] Create `point-cloud-panel.tsx` (color mode, size, EDL, stats) in `apps/geolibre-survey/src/modules/lidar/point-cloud-panel.tsx`
- [x] T107 [US4] Enable Add Data → LiDAR menu in `apps/geolibre-survey/src/modules/import/add-data-menu.tsx`
- [x] T108 [US4] Implement `point-cloud-layer-sync.ts` in `packages/survey-map/src/point-cloud-layer-sync.ts`
- [x] T109 [US4] Publish `lidar.load.progress` and `lidar.node.ready` events in `packages/survey-lidar/src/lidar-engine.ts`
- [x] T110 [US4] Export public API from `packages/survey-lidar/src/index.ts`

**Checkpoint**: User Story 4 independently testable — LiDAR point cloud with LOD

---

## Phase 7: User Story 5 — Manage 3D Layers and Visualization Types (Priority: P2)

**Goal**: Unified 3D layer manager with per-layer visibility, opacity, LOD, clipping, color mode, elevation offset

**Independent Test**: Add terrain + COG + point cloud; toggle visibility independently; clip LiDAR only (FR-034)

### Implementation for User Story 5

- [x] T111 [US5] Extend `Layer3DMetadata` persistence on layer update in `packages/survey-core/src/store/project-store.ts`
- [x] T112 [P] [US5] Create `layer-3d-manager-panel.tsx` in `apps/geolibre-survey/src/modules/layers/layer-3d-manager-panel.tsx`
- [x] T113 [P] [US5] Create `layer-3d-controls.tsx` per-type control widgets in `apps/geolibre-survey/src/modules/layers/layer-3d-controls.tsx`
- [x] T114 [US5] Wire opacity and LOD bias to deck/terrain sync in `packages/survey-map/src/scene-sync-controller.ts`
- [x] T115 [US5] Wire clipping box UI to `useLidarStore` in `apps/geolibre-survey/src/modules/lidar/point-cloud-panel.tsx`
- [x] T116 [US5] Wire elevation offset to terrain sync in `packages/survey-map/src/terrain-mesh-sync.ts`
- [x] T117 [US5] Implement layer draw-order reorder for 3D stack in `packages/survey-map/src/scene-sync-controller.ts`
- [x] T118 [US5] Add 3D Layer Manager to toolbar in `apps/geolibre-survey/src/modules/layout/toolbar.tsx`
- [x] T119 [US5] Register built-in deck layer plugins (GeoJson, Bitmap, PointCloud, Terrain) in `apps/geolibre-survey/src/hooks/useDeckPlugins.ts`

**Checkpoint**: User Story 5 independently testable — 3D layer manager controls

---

## Phase 8: User Story 6 — Perform 3D Measurements and Volume Analysis (Priority: P2)

**Goal**: 3D distance, area, height, volume, cut/fill, profile, cross-section; measurement history export

**Independent Test**: Measure 3D distance between two picked points; volume on DSM polygon vs reference (FR-025)

### Implementation for User Story 6

- [x] T120 [P] [US6] Implement 3D distance/area/bearing ops in `packages/survey-measure3d/src/operations/basic.ts`
- [x] T121 [P] [US6] Implement volume/cut/fill on DEM grid in `packages/survey-measure3d/src/operations/volume.ts`
- [x] T122 [US6] Implement `Measure3DEngine` facade in `packages/survey-measure3d/src/measure3d-engine.ts`
- [x] T123 [US6] Extend `SurveyMeasurement` types for 3D fields in `packages/survey-core/src/store/measurement-store.ts`
- [x] T124 [US6] Integrate deck/terrain picking for 3D points in `packages/survey-measure3d/src/pick-controller.ts`
- [x] T125 [P] [US6] Create `measure3d-toolbar.tsx` in `apps/geolibre-survey/src/modules/measure3d/measure3d-toolbar.tsx`
- [x] T126 [P] [US6] Create `volume-analysis-panel.tsx` in `apps/geolibre-survey/src/modules/measure3d/volume-analysis-panel.tsx`
- [x] T127 [US6] Extend measurement history display for 3D values in `apps/geolibre-survey/src/modules/survey/measurement-history-panel.tsx`
- [x] T128 [US6] Add Analysis → 3D Measure workspace dialog (`mapMode`) in `apps/geolibre-survey/src/modules/layout/survey-workspace-host.tsx`
- [x] T129 [US6] Publish `measure3d.completed` events in `packages/survey-measure3d/src/measure3d-engine.ts`
- [x] T130 [US6] Export public API from `packages/survey-measure3d/src/index.ts`

**Checkpoint**: User Story 6 independently testable — 3D measurement and volume

---

## Phase 9: User Story 7 — Analyze Raster Imagery (Priority: P2)

**Goal**: Band combinations, NDVI/NDWI/NDBI, raster calculator, histogram, stretch, colormap, transparency

**Independent Test**: Load multispectral COG; apply NDVI; click pixel value matches reference (FR-023)

### Implementation for User Story 7

- [x] T131 [P] [US7] Implement band composite renderer in `packages/survey-raster/src/analysis/band-composite.ts`
- [x] T132 [P] [US7] Implement NDVI/NDWI/NDBI indices in `packages/survey-raster/src/analysis/indices.ts`
- [x] T133 [US7] Implement sandboxed raster expression parser in `packages/survey-raster/src/analysis/expression-parser.ts`
- [x] T134 [US7] Implement histogram and band statistics in `packages/survey-raster/src/analysis/statistics.ts`
- [x] T135 [US7] Wire raster calculator to `raster.worker.ts` in `apps/geolibre-survey/src/workers/raster/raster.worker.ts`
- [x] T136 [US7] Implement stretch/gamma/contrast display params in `packages/survey-raster/src/analysis/display-params.ts`
- [x] T137 [P] [US7] Create `raster-analysis-panel.tsx` in `apps/geolibre-survey/src/modules/raster/raster-analysis-panel.tsx`
- [x] T138 [P] [US7] Create `histogram-panel.tsx` in `apps/geolibre-survey/src/modules/raster/histogram-panel.tsx`
- [x] T139 [US7] Add raster analysis workspace entry in `apps/geolibre-survey/src/modules/layout/survey-workspace-host.tsx`
- [x] T140 [US7] Publish `raster.analysis.completed` events in `packages/survey-raster/src/raster-engine.ts`

**Checkpoint**: User Story 7 independently testable — raster analysis on COG

---

## Phase 10: User Story 8 — Use Photogrammetry Overlays (Priority: P2)

**Goal**: Flight lines, camera stations, GCPs, tie points, footprints, mission boundary overlays

**Independent Test**: Load `sample-data/survey/photogrammetry/flight-mission.geojson`; display footprints; inspect camera station (FR-024)

### Implementation for User Story 8

- [x] T141 [US8] Implement GeoJSON/CSV mission importer in `packages/survey-photogrammetry/src/mission-importer.ts`
- [x] T142 [US8] Implement `PhotogrammetryEngine` in `packages/survey-photogrammetry/src/photogrammetry-engine.ts`
- [x] T143 [P] [US8] Implement flight line and footprint layer sync in `packages/survey-photogrammetry/src/overlay-sync.ts`
- [x] T144 [P] [US8] Create `photogrammetry-import-dialog.tsx` in `apps/geolibre-survey/src/modules/photogrammetry/photogrammetry-import-dialog.tsx`
- [x] T145 [P] [US8] Create `camera-station-inspector.tsx` in `apps/geolibre-survey/src/modules/photogrammetry/camera-station-inspector.tsx`
- [x] T146 [US8] Add photogrammetry layer type to Add Data menu in `apps/geolibre-survey/src/modules/import/add-data-menu.tsx`
- [x] T147 [US8] Export public API from `packages/survey-photogrammetry/src/index.ts`

**Checkpoint**: User Story 8 independently testable — photogrammetry QA overlays

---

## Phase 11: User Story 9 — Run Terrain Analysis (Priority: P3)

**Goal**: Viewshed, line-of-sight, watershed, flow direction, slope/aspect analysis with progress and cancel

**Independent Test**: Viewshed on `sample-dem.tif`; compare to reference raster; cancel mid-run (SC-006)

### Implementation for User Story 9

- [x] T148 [P] [US9] Implement viewshed grid algorithm in `packages/survey-terrain/src/analysis/viewshed.ts`
- [x] T149 [P] [US9] Implement line-of-sight in `packages/survey-terrain/src/analysis/line-of-sight.ts`
- [x] T150 [P] [US9] Implement watershed D8 flow in `packages/survey-terrain/src/analysis/watershed.ts`
- [x] T151 [US9] Implement `TerrainAnalysisEngine` in `packages/survey-terrain/src/terrain-analysis-engine.ts`
- [x] T152 [US9] Implement `terrain-analysis.worker.ts` with progress and cancel in `apps/geolibre-survey/src/workers/terrain-analysis/terrain-analysis.worker.ts`
- [x] T153 [P] [US9] Create `terrain-analysis-panel.tsx` in `apps/geolibre-survey/src/modules/terrain/terrain-analysis-panel.tsx`
- [x] T154 [US9] Render analysis result as temporary map layer in `packages/survey-map/src/scene-sync-controller.ts`
- [x] T155 [US9] Publish `terrain.analysis.progress` events in `packages/survey-terrain/src/terrain-analysis-engine.ts`
- [x] T156 [US9] Register `TerrainAnalysisEngine` in `apps/geolibre-survey/src/core/providers.tsx`

**Checkpoint**: User Story 9 independently testable — viewshed and LOS

---

## Phase 12: User Story 10 — Export 3D and Raster Deliverables (Priority: P3)

**Goal**: GeoTIFF, PNG/JPEG viewport, terrain profiles, cross-sections, point cloud snapshots, PDF reports

**Independent Test**: Export viewport PNG and profile PDF; verify georeferencing/metadata (SC-008)

### Implementation for User Story 10

- [x] T157 [P] [US10] Implement viewport PNG/JPEG capture in `packages/survey-export/src/writers/scene-snapshot.ts`
- [x] T158 [P] [US10] Implement GeoTIFF writer for derived rasters in `packages/survey-export/src/writers/geotiff.ts`
- [x] T159 [US10] Implement profile/cross-section CSV/PDF export in `packages/survey-export/src/writers/profile-export.ts`
- [x] T160 [US10] Implement `Export3DEngine` facade in `packages/survey-export/src/export-3d-engine.ts`
- [x] T161 [US10] Add LAS/LAZ export stub per `contracts/export-3d.md` in `packages/survey-export/src/writers/las-export-stub.ts`
- [x] T162 [P] [US10] Extend export wizard with 3D formats in `apps/geolibre-survey/src/modules/export/export-wizard.tsx`
- [x] T163 [US10] Wire scene snapshot from deck+MapLibre canvas in `packages/survey-export/src/export-3d-engine.ts`
- [x] T164 [US10] Publish `export3d.completed` events in `packages/survey-export/src/export-3d-engine.ts`

**Checkpoint**: User Story 10 independently testable — 3D/raster export

---

## Phase 13: User Story 11 — Monitor Performance and Debug 3D Pipelines (Priority: P3)

**Goal**: GPU/FPS/memory monitors, tile inspector, point cloud inspector, worker monitor, performance dashboard

**Independent Test**: Load heavy scene; open performance dashboard; FPS and tile queue update live (FR-039)

### Implementation for User Story 11

- [x] T165 [US11] Implement `FpsMonitor` and low-FPS callback in `packages/survey-gpu/src/fps-monitor.ts`
- [x] T166 [US11] Implement dynamic resolution scaling in `packages/survey-gpu/src/dynamic-resolution.ts`
- [x] T167 [US11] Complete GPU buffer eviction under memory pressure in `packages/survey-gpu/src/gpu-resource-manager.ts`
- [x] T168 [US11] Implement IndexedDB disk tier for `CacheManager` in `packages/survey-cache/src/indexeddb-store.ts`
- [x] T169 [P] [US11] Create `gpu-monitor-panel.tsx` in `apps/geolibre-survey/src/modules/devtools/gpu-monitor-panel.tsx`
- [x] T170 [P] [US11] Create `tile-inspector-panel.tsx` in `apps/geolibre-survey/src/modules/devtools/tile-inspector-panel.tsx`
- [x] T171 [P] [US11] Create `point-cloud-inspector-panel.tsx` in `apps/geolibre-survey/src/modules/devtools/point-cloud-inspector-panel.tsx`
- [x] T172 [US11] Create `performance-dashboard.tsx` in `apps/geolibre-survey/src/modules/devtools/performance-dashboard.tsx`
- [x] T173 [US11] Wire devtools panels to developer mode gate in `apps/geolibre-survey/src/modules/devtools/devtools-panel.tsx`
- [x] T174 [US11] Export public API from `packages/survey-gpu/src/index.ts`

**Checkpoint**: User Story 11 independently testable — performance observability

---

## Phase 14: Analysis Workspace, Rust Bridge & Phase 6 Stubs

**Purpose**: Cross-cutting analysis dock, WASM slots, out-of-scope interfaces (FR-035, FR-036, FR-042)

- [x] T175 Create unified `analysis-workspace-host.tsx` dock panels per `contracts/analysis-workspace.md` in `apps/geolibre-survey/src/modules/analysis/analysis-workspace-host.tsx`
- [x] T176 [P] Wire lidar/raster/terrain/profile/volume panels into analysis workspace in `apps/geolibre-survey/src/modules/analysis/analysis-workspace-host.tsx`
- [x] T177 Implement TypeScript-first WASM slots with `ping()` for lidar/raster/terrain/mesh in `packages/survey-wasm/src/engines/lidar.ts`, `raster.ts`, `terrain.ts`
- [x] T178 [P] Implement `Tile3DRuntimeStub` and extend `BimStub` per `contracts/phase6-stubs.md` in `packages/survey-core/src/interfaces/phase6-stubs.ts`
- [x] T179 Register stub `Tile3DLayer` deck plugin (probe-only) in `packages/survey-plugins/src/deck-plugins/tile3d-stub-layer.ts`

---

## Phase 15: Polish & Cross-Cutting Concerns

**Purpose**: i18n, tests, e2e, CI regression, documentation

- [x] T180 [P] Add `scene.*`, `lidar.*`, `terrain.*`, `raster.*`, `measure3d.*`, `analysis.*` keys to `apps/geolibre-survey/src/i18n/locales/en.json`
- [x] T181 [P] Add Vietnamese translations to `apps/geolibre-survey/src/i18n/locales/vi.json`
- [x] T182 [P] Unit tests for scene bookmarks in `tests/survey/scene/scene-bookmarks.test.ts`
- [x] T183 [P] Unit tests for COG tile pyramid math in `tests/survey/raster/cog-tile-pyramid.test.ts`
- [x] T184 [P] Unit tests for LiDAR octree LOD in `tests/survey/lidar/octree-lod.test.ts`
- [x] T185 [P] Unit tests for terrain profile in `tests/survey/terrain/profile.test.ts`
- [x] T186 [P] Unit tests for measure3d volume in `tests/survey/measure3d/volume.test.ts`
- [x] T187 [P] Unit tests for tile scheduler priority in `tests/survey/tiles/tile-scheduler.test.ts`
- [x] T188 Implement Playwright smoke `e2e/survey/3d-terrain-lidar.spec.ts` (2D→3D, COG layer, LiDAR load)
- [x] T189 Run Phase 1–4 regression via `npm run test:survey` and document SC-010 in `specs/005-3d-terrain-lidar/quickstart.md`
- [ ] T190 Verify `npm run ci` passes with Phase 5 packages in root `package.json` workspaces

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS all user stories**
- **User Stories (Phases 3–13)**: Depend on Foundational
- **Cross-cutting (Phase 14)**: Depends on US5–US7 panels existing
- **Polish (Phase 15)**: Depends on desired user stories complete

### User Story Dependencies

| Story | Priority | Depends on | Notes |
|-------|----------|------------|-------|
| US1 Scene | P1 | Foundational | **MVP** — no other stories required |
| US2 COG | P1 | Foundational, US1 (3d mode optional) | Tile/cache from Phase 2 skeleton |
| US3 Terrain | P1 | Foundational, US1 | MapLibre terrain mesh |
| US4 LiDAR | P1 | Foundational, US1, deck overlay | Largest P1 story |
| US5 3D layers | P2 | US2–US4 layer types | Manager UI |
| US6 3D measure | P2 | US3 or US4 surfaces | Extends Phase 4 measure |
| US7 Raster analysis | P2 | US2 COG layer | |
| US8 Photogrammetry | P2 | US2 orthophoto optional | Independent GeoJSON import |
| US9 Terrain analysis | P3 | US3 DEM | Worker-heavy |
| US10 Export | P3 | US1, US3, US6 | Snapshot + profile |
| US11 DevTools | P3 | US2, US4, tile/gpu | Observability |

### Parallel Opportunities

- **Phase 1**: T002–T009, T013–T017 parallel after T001
- **Phase 2**: T020–T025, T030–T032, T037–T039, T044–T046 parallel
- **US1**: T051–T052, T056–T057 parallel
- **US2**: T063–T064, T071–T072 parallel
- **US3**: T080–T081, T085–T086 parallel
- **US4**: T091–T094, T105–T106 parallel
- **US7**: T131–T132, T137–T138 parallel
- **Polish**: T180–T187 all parallel

### Parallel Example: User Story 4

```bash
# Parsers in parallel:
T091 las-parser.ts
T092 laz-parser.ts
T093 copc-reader.ts
T094 ept-reader.ts
# Then sequential: T095 octree → T096 worker → T097 engine → T098 renderer
```

### Parallel Example: User Story 1 (MVP)

```bash
T049 scene-manager.ts
T051 camera-bookmarks.ts
T052 view-presets.ts
# Then T054 scene-engine.ts → T055 map integration → T056 toolbar
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T018)
2. Complete Phase 2: Foundational (T019–T048)
3. Complete Phase 3: User Story 1 (T049–T062)
4. **STOP and VALIDATE**: Switch 2D ↔ 3D; save/restore bookmark; layers preserved
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → 3D infrastructure ready
2. US1 → Scene engine (MVP)
3. US2 → COG streaming
4. US3 → Terrain DEM
5. US4 → LiDAR point clouds
6. US5 → 3D layer manager
7. US6 + US7 → 3D measure + raster analysis
8. US8 → Photogrammetry overlays
9. US9 → Terrain analysis
10. US10 + US11 → Export + devtools
11. Phase 14 → Analysis workspace + WASM/stubs
12. Polish → i18n, tests, e2e, CI (SC-010)

### Parallel Team Strategy

| Developer | Stories after Foundational |
|-----------|---------------------------|
| A | US1 → US5 (scene + layer manager) |
| B | US2 → US7 (COG + raster analysis) |
| C | US3 → US9 (terrain + analysis) |
| D | US4 → US11 (LiDAR + devtools) |
| E | US6 → US8 → US10 → Polish (measure, photo, export, QA) |

---

## Notes

- Total tasks: **190** (T001–T190)
- MVP scope: **Phases 1–3** (T001–T062) = **62 tasks**
- US2–US4 are all P1 — recommend sequential COG → Terrain → LiDAR after US1 for integration stability
- All LiDAR/raster/terrain parsers MUST stay in `apps/geolibre-survey/src/workers/`
- Replace Phase 4 `PointCloudLayerStub` / `RasterServiceStub` — do not duplicate import menus
- Schema **1.4.0** required before persisting `SceneConfig` or `Layer3DMetadata`
- Phase 6 stubs (3D Tiles full, BIM, collaboration): interface only per FR-042
