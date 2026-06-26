# Implementation Plan: Geospatial Processing Engine (Phase 3)

**Branch**: `003-geospatial-processing-engine` | **Date**: 2026-06-26 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/003-geospatial-processing-engine/spec.md`

## Summary

Phase 3 transforms GeoLibre Survey from a GIS viewer into a **browser-based geospatial processing platform**. It adds **DuckDB-WASM** for SQL-backed attribute exploration at million-row scale, a **VN-2000 coordinate engine** with batch transformation (100–1M points), **CRS detection + wizard**, **Shapefile import**, **geometry operations** (Turf.js behind swappable interface), **spatial indexing** (Flatbush), **data validation reports**, **export wizard**, **worker pool** with cancel/retry/resume, **developer diagnostics**, and **Rust/WASM bridge** contracts. All heavy work runs in Web Workers; no backend. DXF/DWG/LiDAR/COG/BIM/3D remain interface stubs for Phase 4.

Technical approach: new packages `@survey/duckdb`, `@survey/coords`, `@survey/geometry`, `@survey/spatial`, `@survey/export`; extend `@survey/workers`, `@survey/wasm`, `@survey/import`, `@survey/core`; DuckDB worker + dedicated processing workers in app; schema bump to **1.2.0**; VN-2000 definitions as versioned JSON data.

## Technical Context

**Language/Version**: TypeScript 5.x / 6.x, Node 22+, React 19; Rust (optional WASM modules, Phase 3 prepares bridge only)  
**Primary Dependencies**: `@duckdb/duckdb-wasm` 1.33.x, `@turf/turf` 7.x (geometry), `flatbush` 4.x (spatial index), `shapefile` / `shpjs` (shapefile), `proj4` 2.x (small-batch CRS fallback), `@xmldom/xmldom` (XML in workers), existing Phase 2 stack (MapLibre, Zustand, papaparse, xlsx, workers)  
**Storage**: localStorage project metadata (schema 1.2.0); DuckDB in-memory + optional IndexedDB for batch checkpoints and query cache; FeatureStore remains runtime with DuckDB as analytical source of truth for tabular access  
**Testing**: Node test runner + tsx (`tests/survey/duckdb/`, `tests/survey/coords/`, `tests/survey/geometry/`); Playwright `e2e/survey/processing.spec.ts`, extend `import.spec.ts` for shapefile  
**Target Platform**: Modern desktop browsers (Chromium primary, Firefox); WASM + Worker support required; 8 GB+ RAM recommended for 1M-row workloads  
**Project Type**: Web application (npm workspaces monorepo extension)  
**Performance Goals**: Attribute filter/page &lt;1s at 100k rows (SC-001); batch 100k point transform without UI freeze (SC-002); spatial click &lt;500 ms at 50k points (SC-005); cancel job &lt;5s (SC-008)  
**Constraints**: No backend processing; extend Phase 1/2 architecture only; heavy ops in workers; proj4js only for small batches — large batches via worker chunking or future PROJ WASM; no DXF/DWG/LiDAR/COG implementation  
**Scale/Scope**: 10 user stories; 5 new packages; ~20 new app modules; 6+ worker types; VN-2000 library (63 provinces × 3°/6° zones)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| Constitution ratified | ⚠️ N/A | Template-only; interim gates from `CLAUDE.md` + spec |
| Extend existing architecture | ✅ PASS | New packages additive; no app replacement |
| Library-first / module isolation | ✅ PASS | DuckDB, coords, geometry, spatial, export isolated |
| Test coverage for contracts | ✅ PASS | Unit tests per engine + e2e processing flows |
| No secrets in repo | ✅ PASS | Client-side only |
| i18n for user strings | ✅ PASS | `processing.*`, `coords.*`, `export.*`, `validation.*` keys |
| No console.log in production | ✅ PASS | `@survey/core` logger |
| Branch workflow | ✅ PASS | `003-geospatial-processing-engine` |
| Security: validate user input/SQL | ✅ PASS | Parameterized queries; SQL console read-only by default |
| Worker-only heavy compute | ✅ PASS | FR-045; DuckDB + transforms in workers |

**Post-design re-check**: All gates pass. DuckDB adds ~20 MB WASM — acceptable for surveying workstations; lazy-loaded on first analytical use (research R1). proj4js fallback for small batches documented; PROJ WASM slot reserved in `@survey/wasm`.

## Project Structure

### Documentation (this feature)

```text
specs/003-geospatial-processing-engine/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1 entities + schema 1.2.0
├── quickstart.md        # Dev/processing testing guide
├── contracts/
│   ├── duckdb-engine.md
│   ├── coordinate-engine.md
│   ├── geometry-engine.md
│   ├── spatial-index.md
│   ├── processing-worker-protocol.md
│   ├── export-engine.md
│   ├── crs-detection.md
│   ├── rust-bridge.md
│   └── shapefile-import.md
└── tasks.md             # (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
sample-data/survey/
├── large/                         # 100k+ row CSV/GeoJSON for perf tests
├── vn2000/                        # Reference point pairs WGS84 ↔ VN-2000
├── shapefile/                     # SHP+SHX+DBF ± PRJ, ZIP archives
└── validation/                    # Defect seed datasets

packages/survey-duckdb/            # NEW
├── package.json
└── src/
    ├── index.ts
    ├── database-manager.ts
    ├── query-service.ts
    ├── table-provider.ts
    ├── query-history.ts
    └── result-cache.ts

packages/survey-coords/              # NEW
├── package.json
├── data/
│   └── vn2000-zones.json          # 63 provinces, 3°/6° definitions
└── src/
    ├── index.ts
    ├── coordinate-engine.ts
    ├── projection-registry.ts
    ├── coordinate-transformer.ts
    ├── projection-provider.ts
    ├── crs-detector.ts
    └── types.ts

packages/survey-geometry/            # NEW
├── package.json
└── src/
    ├── index.ts
    ├── geometry-engine.ts         # Turf-backed default
    └── operations/                # distance, area, buffer, etc.

packages/survey-spatial/             # NEW
├── package.json
└── src/
    ├── index.ts
    ├── spatial-index.ts           # Flatbush wrapper
    └── viewport-query.ts

packages/survey-export/              # NEW
├── package.json
└── src/
    ├── index.ts
    ├── export-engine.ts
    ├── export-wizard-state.ts
    └── writers/                   # geojson, csv, xlsx, kml, gpx

packages/survey-validate/            # NEW (or survey-import/validate/)
└── src/
    ├── validation-engine.ts
    └── rules/

packages/survey-core/src/
├── store/
│   ├── duckdb-store.ts            # session registry
│   ├── processing-store.ts        # batch job state
│   └── attribute-store.ts         # extend: SQL query state
├── interfaces/
│   └── engines.ts                 # replace stubs with real contracts
└── project/
    └── project-serializer.ts      # schema 1.2.0

packages/survey-workers/src/
├── worker-manager.ts              # + worker pool, priority, resume
├── processing-protocol.ts         # NEW message types
└── duckdb-protocol.ts             # NEW

packages/survey-wasm/src/
├── loader.ts                      # extend: real module slots
├── bridge.ts                      # CoordinateEngine/GeometryEngine WASM adapters
└── contracts/

packages/survey-import/src/
├── builtins.ts                    # shapefile supported: true
└── shapefile/                     # detector helpers

apps/geolibre-survey/src/
├── modules/
│   ├── attribute/
│   │   ├── attribute-table.tsx    # rewrite: DuckDB-backed
│   │   ├── attribute-toolbar.tsx
│   │   └── column-settings.tsx    # visibility, freeze
│   ├── coords/
│   │   ├── crs-wizard.tsx
│   │   ├── batch-transform-dialog.tsx
│   │   └── projection-viewer.tsx  # dev tool
│   ├── processing/
│   │   ├── geometry-tools-panel.tsx
│   │   └── validation-report-panel.tsx
│   ├── export/
│   │   └── export-wizard.tsx
│   └── devtools/
│       ├── duckdb-console.tsx
│       ├── worker-monitor.tsx
│       └── performance-panel.tsx
├── workers/
│   ├── duckdb/
│   │   └── duckdb.worker.ts
│   ├── coords/
│   │   └── transform.worker.ts
│   ├── geometry/
│   │   └── geometry.worker.ts
│   ├── import/
│   │   └── shapefile.worker.ts
│   └── pool/
│       └── worker-pool.ts

tests/survey/
├── duckdb/
├── coords/
├── geometry/
├── spatial/
└── export/

e2e/survey/
├── processing.spec.ts
└── shapefile-import.spec.ts
```

**Structure Decision**: Five new domain packages plus `survey-validate`; DuckDB and processing workers under app for Vite bundling (same pattern as Phase 2 import workers). `@survey/core` engines.ts becomes facade wiring to real implementations.

## Implementation Phases (for /speckit.tasks)

| Phase | Focus | Key deliverables |
|-------|-------|------------------|
| P0 | Scaffold | New packages, deps, schema 1.2.0, sample-data/large, worker protocols |
| P1 | DuckDB core | DatabaseManager, DuckDB worker, TableProvider, register layer tables |
| P2 | Attribute table | SQL pagination, virtual scroll, column freeze/hide, export filtered |
| P3 | Coordinate engine | ProjectionRegistry, VN-2000 JSON, transform worker, batch UI |
| P4 | CRS | Detector, wizard, project persistence |
| P5 | Shapefile | shapefile worker, PRJ mapping, import integration |
| P6 | Geometry + spatial | GeometryEngine, SpatialIndex, map hit test upgrade |
| P7 | Validation + export | ValidationEngine, ExportWizard, writers |
| P8 | Task queue + pool | Priority, retry, resume, IndexedDB checkpoints |
| P9 | Devtools + WASM bridge | Console, monitor, WasmBridge contracts |
| P10 | Polish | i18n, e2e, CI, quickstart validation |

## Complexity Tracking

> No unjustified constitution violations.

| Decision | Why | Simpler alternative rejected |
|----------|-----|------------------------------|
| 5 new packages | Isolated testable domains (duckdb, coords, geometry, spatial, export) | Monolithic `@survey/processing` becomes unmaintainable at 17 modules |
| DuckDB + FeatureStore dual layer | SQL for attributes; FeatureStore for map sync | FeatureStore-only cannot do million-row SQL (Phase 2 R4) |
| Flatbush over rbush | Static bulk-load index fits layer import; smaller WASM-free | rbush better for dynamic edits but heavier API for Phase 3 MVP |
| proj4js fallback + WASM slot | Ship Phase 3 without blocking on PROJ WASM build | Waiting for PROJ WASM delays VN-2000 delivery |
| IndexedDB checkpoints | Resume batch jobs after refresh | In-memory only loses SC-009 resume guarantee |

## Artifacts Generated

| Artifact | Path | Status |
|----------|------|--------|
| Research | [research.md](./research.md) | ✅ Complete |
| Data model | [data-model.md](./data-model.md) | ✅ Complete |
| DuckDB contract | [contracts/duckdb-engine.md](./contracts/duckdb-engine.md) | ✅ Complete |
| Coordinate contract | [contracts/coordinate-engine.md](./contracts/coordinate-engine.md) | ✅ Complete |
| Geometry contract | [contracts/geometry-engine.md](./contracts/geometry-engine.md) | ✅ Complete |
| Spatial index contract | [contracts/spatial-index.md](./contracts/spatial-index.md) | ✅ Complete |
| Processing worker protocol | [contracts/processing-worker-protocol.md](./contracts/processing-worker-protocol.md) | ✅ Complete |
| Export contract | [contracts/export-engine.md](./contracts/export-engine.md) | ✅ Complete |
| CRS detection contract | [contracts/crs-detection.md](./contracts/crs-detection.md) | ✅ Complete |
| Rust bridge contract | [contracts/rust-bridge.md](./contracts/rust-bridge.md) | ✅ Complete |
| Shapefile import contract | [contracts/shapefile-import.md](./contracts/shapefile-import.md) | ✅ Complete |
| Quickstart | [quickstart.md](./quickstart.md) | ✅ Complete |

**Next command**: `/speckit.tasks` to generate dependency-ordered `tasks.md`.
