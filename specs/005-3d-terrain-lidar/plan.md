# Implementation Plan: 3D Terrain, LiDAR, COG & Photogrammetry Platform (Phase 5)

**Branch**: `005-3d-terrain-lidar` | **Date**: 2026-06-26 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/005-3d-terrain-lidar/spec.md`

## Summary

Phase 5 extends GeoLibre Survey into a **professional browser-based 3D WebGIS platform** for survey, cadastral, planning, infrastructure, and remote sensing workflows. It delivers a **Scene Engine** (2D / 2.5D / 3D with camera bookmarks and lighting), **deck.gl visualization layer plugins**, **LiDAR ingestion** (LAS/LAZ/COPC/EPT), **hundred-million-point rendering** (LOD octree, EDL, clipping), **DEM/DTM/DSM terrain** with derivatives, **COG streaming** and **raster analysis**, **photogrammetry overlays**, **3D measurement & volume**, **terrain analysis** (viewshed, LOS, watershed), unified **tile/streaming/cache/GPU** infrastructure, **3D layer manager & analysis workspace**, **Rust/WASM-ready bridges**, **3D export**, and **developer performance tools**. All heavy work runs in the **worker pool**; visualization is **browser-only** (no render backend). Phase 4 stubs (`PointCloudLayerStub`, `RasterServiceStub`, `TerrainMeshStub`, `getDeckBridge`) are **replaced with production implementations**. Schema bump to **1.4.0**. BIM/IFC, full Cesium 3D Tiles runtime, IoT, and collaboration remain **interface stubs** for Phase 6.

Technical approach: nine new packages (`@survey/scene`, `@survey/lidar`, `@survey/terrain`, `@survey/raster`, `@survey/tiles`, `@survey/cache`, `@survey/gpu`, `@survey/photogrammetry`, `@survey/measure3d`); extend `@survey/map` (deck overlay, 3D sync), `@survey/core`, `@survey/workers`, `@survey/wasm`, `@survey/export`, `@survey/plugins`; dedicated workers (`lidar`, `raster`, `terrain`, `terrain-analysis`); sample data under `sample-data/survey/lidar/`, `raster/`, `terrain/`, `photogrammetry/`.

## Technical Context

**Language/Version**: TypeScript 5.x / 6.x, Node 22+, React 19; Rust (optional WASM modules — bridge contracts extended for LiDAR/raster/terrain)  
**Primary Dependencies**: MapLibre GL JS 5.x (2D/terrain mesh base), **deck.gl 9.x** + `@deck.gl/mapbox` overlay, **geotiff.js** (COG range reads), **@loaders.gl/las** + **copc** (LiDAR), `@developmentseed/deck.gl-geotiff` patterns (raster tiles), existing Phase 1–4 stack (Zustand, worker pool, command/event bus, Flatbush, proj4/VN-2000)  
**Storage**: localStorage project metadata (schema **1.4.0**); IndexedDB tile/raster/point-cloud disk cache; in-memory LRU pools via `@survey/cache`; session 3D measurement history  
**Testing**: Node test runner + tsx (`tests/survey/scene/`, `lidar/`, `terrain/`, `raster/`, `tiles/`, `measure3d/`); Playwright `e2e/survey/3d-terrain-lidar.spec.ts`  
**Target Platform**: Modern desktop browsers with WebGL2 (Chromium primary, Firefox secondary); 16 GB RAM recommended for large COG + LiDAR; dedicated GPU preferred  
**Project Type**: Web application (npm workspaces monorepo extension)  
**Performance Goals**: 2D↔3D switch <3 s (SC-001); COG 10 GB review <5% download in 10 min (SC-002); 10M+ point cloud interactive orbit (SC-003); UI actions <500 ms perceived (SC-004); viewshed 2048² <30 s (SC-006)  
**Constraints**: Extend Phase 1–4 only; no render backend; no BIM/IFC/IoT/full 3D Tiles production; metric + VN-2000 primary; worker-first for parse/analysis  
**Scale/Scope**: 11 user stories; 9 new packages; ~45 new app modules; 4+ new worker types; 20 functional modules; 42 FRs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| Constitution ratified | ⚠️ N/A | Template-only; interim gates from `CLAUDE.md` + spec |
| Extend existing architecture | ✅ PASS | Plugin + worker pool + command bus + event bus unchanged |
| Library-first / module isolation | ✅ PASS | scene, lidar, terrain, raster, tiles, cache, gpu isolated |
| Test coverage for contracts | ✅ PASS | Unit tests per engine + COG range mock + LiDAR header parse + LOD math |
| No secrets in repo | ✅ PASS | COG URLs user-supplied; no API keys bundled |
| i18n for user strings | ✅ PASS | `scene.*`, `lidar.*`, `terrain.*`, `raster.*`, `measure3d.*`, `analysis.*` |
| No console.log in production | ✅ PASS | `@survey/core` logger |
| Branch workflow | ✅ PASS | `005-3d-terrain-lidar` |
| Security: validate inputs | ✅ PASS | URL allowlist for COG; file size limits; expression sandbox for raster calc |
| Worker-only heavy compute | ✅ PASS | LAS parse, octree build, viewshed, raster calc in workers |
| Plugin extensibility | ✅ PASS | Deck layer plugins, point cloud loaders, raster services |
| Browser-only visualization | ✅ PASS | No server render path (FR-041) |
| Phase 1–4 regression | ✅ PASS | SC-010 gates CI on existing suites |

**Post-design re-check**: All gates pass. deck.gl + geotiff.js add bundle weight — lazy-loaded per mode (research R2, R5). LiDAR WASM decompress isolated in worker (research R3).

## Project Structure

### Documentation (this feature)

```text
specs/005-3d-terrain-lidar/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── scene-engine.md
│   ├── deck-layer-plugin.md
│   ├── lidar-engine.md
│   ├── terrain-engine.md
│   ├── cog-raster-engine.md
│   ├── tile-streaming-cache.md
│   ├── gpu-engine.md
│   ├── measure3d-engine.md
│   ├── analysis-workspace.md
│   ├── photogrammetry-service.md
│   ├── rust-bridge-3d.md
│   ├── export-3d.md
│   └── phase6-stubs.md
└── tasks.md             # (/speckit.tasks)
```

### Source Code (repository root)

```text
sample-data/survey/
├── lidar/                         # Small LAS/LAZ fixtures, COPC manifest samples
├── raster/                        # COG test tiles, multispectral snippets
├── terrain/                       # DEM GeoTIFF, reference elevation profiles
└── photogrammetry/                # Flight lines, camera stations, footprints GeoJSON

packages/survey-scene/             # NEW — SceneManager, camera, bookmarks, 2D/2.5D/3D mode
packages/survey-lidar/             # NEW — LAS/LAZ/COPC/EPT parse, octree, statistics
packages/survey-terrain/           # NEW — DEM engine, derivatives, terrain analysis ops
packages/survey-raster/            # NEW — COG reader, raster analysis, histogram
packages/survey-tiles/             # NEW — Tile scheduler, loader, prefetch
packages/survey-cache/             # NEW — Memory + IndexedDB LRU, eviction
packages/survey-gpu/                 # NEW — Buffer/texture pools, FPS stats, WebGPU iface
packages/survey-photogrammetry/    # NEW — Mission overlay model + importers
packages/survey-measure3d/         # NEW — 3D measure, volume, profile on surfaces

packages/survey-map/src/
├── deck-overlay.ts                # Replace deck-bridge stub — MapboxOverlay lifecycle
├── scene-sync-controller.ts       # Bridge SceneStore ↔ MapLibre + deck layers
├── terrain-mesh-sync.ts
└── point-cloud-layer-sync.ts

packages/survey-core/src/
├── store/scene-store.ts
├── store/lidar-store.ts
├── store/terrain-store.ts
├── store/raster-analysis-store.ts
└── interfaces/engines.ts          # Replace stubs with real engine interfaces

packages/survey-wasm/src/          # Extend: lidar, raster, terrain, mesh WASM slots
packages/survey-export/src/        # GeoTIFF write, scene snapshot, profile export

apps/geolibre-survey/src/modules/
├── scene/ | lidar/ | terrain/ | raster/
├── analysis/ | measure3d/ | photogrammetry/
└── devtools/                      # GPU/tile/point-cloud inspectors

apps/geolibre-survey/src/workers/
├── lidar/lidar.worker.ts
├── raster/raster.worker.ts
├── terrain/terrain.worker.ts
└── terrain-analysis/terrain-analysis.worker.ts

tests/survey/scene| lidar| terrain| raster| tiles| measure3d/
e2e/survey/3d-terrain-lidar.spec.ts
```

**Structure Decision**: Nine domain packages mirror the 20 spec modules in cohesive boundaries; `@survey/map` owns MapLibre + deck.gl composition; `@survey/tiles` + `@survey/cache` shared by COG, terrain tiles, and EPT; UI modules grouped by analysis workflow under `apps/geolibre-survey/src/modules/`.

## Implementation Phases (for /speckit.tasks)

| Phase | Focus | Key deliverables |
|-------|-------|------------------|
| P0 | Scaffold | Packages, schema 1.4.0, sample-data, worker protocols, replace Phase 4 stubs |
| P1 | Scene engine | SceneStore, 2D/2.5D/3D switch, camera bookmarks, compass integration |
| P2 | deck.gl overlay | MapboxOverlay, DeckLayerPlugin registry, layer sync controller |
| P3 | COG / raster | geotiff.js reader, tile cache, COG layer, metadata panel |
| P4 | Raster analysis | Band combo, NDVI/NDWI/NDBI, stretch, raster calculator worker |
| P5 | Terrain DEM | TerrainEngine, mesh sync, hillshade/slope/aspect, elevation query |
| P6 | LiDAR parse | lidar.worker, LAS/LAZ header, COPC/EPT connectors, statistics |
| P7 | Point cloud render | Octree LOD, PointCloudLayer, color-by, EDL, picking, clipping |
| P8 | 3D layer manager | Layer panel extensions, opacity/LOD/clipping per 3D layer |
| P9 | 3D measurement | measure3d engine, volume/cut-fill, extend measurement history |
| P10 | Terrain analysis | Viewshed, LOS, watershed worker, progress + cancel |
| P11 | Photogrammetry | Mission importer, flight lines, footprints overlay |
| P12 | Tile/cache/GPU | Tile scheduler, IndexedDB cache, GPU pool, dynamic resolution |
| P13 | Analysis workspace | Dock panels for LiDAR/raster/terrain/profile/volume |
| P14 | Export 3D | GeoTIFF/PNG/PDF profile, scene snapshot |
| P15 | DevTools | GPU/FPS/tile/point-cloud inspectors, performance dashboard |
| P16 | Rust bridge | WASM interface stubs for lidar/raster/terrain/mesh |
| P17 | Phase 6 stubs | 3D Tiles full runtime, BIM interfaces |
| P18 | Polish | i18n vi/en, e2e, CI, quickstart, regression SC-010 |

## Complexity Tracking

| Decision | Why | Simpler alternative rejected |
|----------|-----|------------------------------|
| 9 new packages | Scene, LiDAR, terrain, raster, tiles, cache, GPU, photogrammetry, measure3d are distinct domains with different workers | Monolithic `@survey/3d` becomes unmaintainable at 20 modules |
| deck.gl + MapLibre dual stack | Spec requires deck layers (PointCloud, Terrain, Tile3D) while preserving Phase 1–4 MapLibre vector sync | MapLibre-only cannot render hundred-million-point clouds with EDL |
| geotiff.js COG reader | Mature range-request support; aligns with geolibre-desktop deck.gl-geotiff patterns | Full-file GeoTIFF load fails SC-002 for 10 GB COG |
| Octree in worker + GPU upload queue | Keeps main thread responsive for SC-003/SC-004 | Loading entire LAS into main-thread ArrayBuffer crashes tab |
| IndexedDB tile cache | Enables repeat COG/EPT pan without re-download | Memory-only cache fails SC-002 on revisit |
| Separate terrain-analysis worker | Viewshed 2048² blocks if run on main thread | Inline Turf viewshed insufficient for DEM grid analysis |
| Extend measure store vs new | Reuse history UI patterns from Phase 4 | Duplicate measurement UX confuses users |
| Phase 6 stubs for 3D Tiles/BIM | Spec FR-042 explicit out-of-scope | Full Cesium runtime is multi-month scope creep |

## Artifacts Generated

| Artifact | Path | Status |
|----------|------|--------|
| Research | [research.md](./research.md) | ✅ Complete |
| Data model | [data-model.md](./data-model.md) | ✅ Complete |
| Contracts | [contracts/](./contracts/) | ✅ 13 files |
| Quickstart | [quickstart.md](./quickstart.md) | ✅ Complete |

**Next command**: `/speckit.tasks` to generate dependency-ordered `tasks.md`.
