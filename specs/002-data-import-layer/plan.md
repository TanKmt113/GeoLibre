# Implementation Plan: Data Import & Layer Engine (Phase 2)

**Branch**: `002-data-import-layer` | **Date**: 2026-06-26 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/002-data-import-layer/spec.md`

## Summary

Phase 2 extends the Phase 1 surveying GIS foundation (`apps/geolibre-survey` + `@survey/*`) with a **complete browser-based import and layer engine**. Users drag or pick GIS files; a unified **ImportManager** pipeline detects format, parses in **per-format Web Workers**, shows preview/validation, and creates MapLibre-rendered vector layers with default styles. The **layer engine** gains real geometry, metadata, zoom-to-layer, and folder type. **Attribute tables** (virtual scroll), **map feature interaction** (click, hover, popup, box select, flash), and **plugin `registerImporter()`** round out the deliverable. Shapefile/FileGDB/GeoPackage remain interface-only; DuckDB/PROJ/DXF/DWG/LiDAR/COG excluded.

Technical approach: new `@survey/import` package; extend stores in `@survey/core`; `LayerSyncController` in `@survey/map`; import worker entries in app + `@survey/workers` protocol; UI modules in app shell; schema bump to **1.1.0**.

## Technical Context

**Language/Version**: TypeScript 5.x / 6.x, Node 22+, React 19  
**Primary Dependencies**: MapLibre GL JS 5.x, Zustand, TanStack Query v5, papaparse, xlsx (SheetJS), topojson-client, @tmcw/togeojson, @turf/bbox, @tanstack/react-virtual, @dnd-kit (existing)  
**Storage**: localStorage for project/layer metadata (schema 1.1.0); in-memory FeatureStore for geometries (not full localStorage)  
**Testing**: Node test runner + tsx (`tests/survey/import/`, `tests/survey/geo/`); Playwright `e2e/survey/import.spec.ts`  
**Target Platform**: Modern desktop browsers (Chromium primary); viewport ≥1280×720  
**Project Type**: Web application (npm workspaces monorepo extension)  
**Performance Goals**: Import &lt;30s for 10 MB GeoJSON (SC-001); attribute scroll/search &lt;200 ms at 10k+ rows (SC-004); main thread never blocked during parse (FR-004)  
**Constraints**: No DuckDB/PROJ WASM; no binary GIS parsers; extend Phase 1 architecture only; all parsers in workers  
**Scale/Scope**: 6 built-in importers + 3 stub importers; 8 user stories; ~12 new app modules; 1 new package

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| Constitution ratified | ⚠️ N/A | Template-only; interim gates from `CLAUDE.md` + spec |
| Extend existing architecture | ✅ PASS | No new app; `@survey/import` additive package |
| Library-first / module isolation | ✅ PASS | Import engine isolated in `@survey/import` |
| Test coverage for contracts | ✅ PASS | Import manager, geo utils, worker protocol, e2e import |
| No secrets in repo | ✅ PASS | Client-side files only |
| i18n for user strings | ✅ PASS | `import.*`, `attribute.*` keys vi/en |
| No console.log in production | ✅ PASS | `@survey/core` logger |
| Branch workflow | ✅ PASS | `002-data-import-layer` |
| Security: validate user files | ✅ PASS | Validation pipeline before layer commit |

**Post-design re-check**: All gates pass. FeatureStore not persisted to localStorage is an intentional trade-off documented in research R4 (memory vs. quota).

## Project Structure

### Documentation (this feature)

```text
specs/002-data-import-layer/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1 entities + extensions
├── quickstart.md        # Dev/import testing guide
├── contracts/
│   ├── import-engine.md
│   ├── import-worker-protocol.md
│   ├── importer-plugin.md
│   ├── layer-sync.md
│   └── style-engine.md
└── tasks.md             # (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
sample-data/survey/                    # FR-044 test fixtures

packages/survey-import/                # NEW
├── package.json
└── src/
    ├── index.ts
    ├── import-manager.ts
    ├── importer-registry.ts
    ├── file-detector.ts
    ├── import-pipeline.ts
    ├── layer-builder.ts
    ├── builtins.ts
    ├── geo/
    │   ├── bounds.ts
    │   ├── validate.ts
    │   ├── geometry-type.ts
    │   └── repair.ts                  # stub interface
    ├── styles/
    │   ├── style-resolver.ts
    │   └── palette.ts
    ├── interfaces/
    │   └── binary-formats.ts          # Shapefile, GDB, GPKG stubs
    └── types.ts

packages/survey-core/src/
├── store/
│   ├── import-store.ts                # NEW
│   ├── feature-store.ts               # NEW
│   ├── selection-store.ts             # NEW
│   └── attribute-store.ts             # NEW
├── layer/
│   └── layer-metadata.ts              # typed metadata helpers
├── project/
│   └── project-serializer.ts          # schema 1.1.0 migration
└── types/index.ts                     # + folder LayerType, import events

packages/survey-map/src/
├── layer-sync-controller.ts           # NEW
├── interaction/
│   ├── feature-query.ts
│   ├── box-select.ts
│   └── flash-feature.ts
└── style/
    └── maplibre-style.ts

packages/survey-workers/src/
├── worker-manager.ts                  # + registerImportWorker
└── import-protocol.ts                 # message types

packages/survey-plugins/src/
├── plugin-registry.ts                 # + registerImporter
└── types.ts

apps/geolibre-survey/src/
├── modules/
│   ├── import/
│   │   ├── drop-zone.tsx
│   │   ├── import-preview-dialog.tsx
│   │   ├── csv-options-panel.tsx
│   │   ├── excel-sheet-panel.tsx
│   │   └── use-import.ts
│   ├── layer/
│   │   ├── layer-panel.tsx            # extend: metadata, zoom-to
│   │   └── layer-metadata-panel.tsx
│   ├── attribute/
│   │   ├── attribute-table.tsx
│   │   └── attribute-toolbar.tsx
│   ├── map/
│   │   ├── map-canvas.tsx             # wire LayerSyncController
│   │   ├── feature-popup.tsx
│   │   └── feature-tooltip.tsx
│   └── selection/
│       └── selection-toolbar.tsx
├── workers/import/
│   ├── geojson.worker.ts
│   ├── topojson.worker.ts
│   ├── kml.worker.ts
│   ├── gpx.worker.ts
│   ├── csv.worker.ts
│   └── excel.worker.ts
└── plugins/
    └── hello-import/                  # reference importer plugin

tests/survey/
├── import/
│   ├── import-manager.test.ts
│   ├── file-detector.test.ts
│   └── importer-registry.test.ts
└── geo/
    ├── bounds.test.ts
    └── validate.test.ts

e2e/survey/
└── import.spec.ts
```

**Structure Decision**: Single web app extension with one new package (`@survey/import`). Workers live under app `src/workers/import/` for Vite bundling; protocol types shared via `@survey/workers`.

## Implementation Phases (for /speckit.tasks)

| Phase | Focus | Key deliverables |
|-------|-------|------------------|
| P0 | Scaffold | `@survey/import` package, schema 1.1.0, sample-data, deps |
| P1 | Import core | Registry, detector, pipeline, worker protocol, geojson worker |
| P2 | Formats | topojson, kml, gpx, csv, excel workers + preview UI |
| P3 | Layer engine | FeatureStore, LayerBuilder, LayerSyncController, styles |
| P4 | UI import | Drag-drop, file picker, preview dialog, notifications |
| P5 | Attribute table | Virtual scroll, search/sort/filter, mock edit |
| P6 | Map interaction | Click, hover, popup, multi/box select, flash, fit bounds |
| P7 | Plugins & polish | `registerImporter`, hello-import, i18n, e2e, CI |

## Complexity Tracking

> No constitution violations requiring justification.

| Decision | Why | Simpler alternative rejected |
|----------|-----|------------------------------|
| New `@survey/import` package | Testable import domain + plugin surface | App-only import logic not reusable |
| In-memory FeatureStore | localStorage cannot hold large geometries | Full persist would fail SC-004/FR-041 |
| Per-format workers | Isolate bundle size (SheetJS) | Monolithic worker loads all parsers |

## Artifacts Generated

| Artifact | Path | Status |
|----------|------|--------|
| Research | [research.md](./research.md) | ✅ Complete |
| Data model | [data-model.md](./data-model.md) | ✅ Complete |
| Import engine contract | [contracts/import-engine.md](./contracts/import-engine.md) | ✅ Complete |
| Worker protocol | [contracts/import-worker-protocol.md](./contracts/import-worker-protocol.md) | ✅ Complete |
| Plugin importer API | [contracts/importer-plugin.md](./contracts/importer-plugin.md) | ✅ Complete |
| Layer sync contract | [contracts/layer-sync.md](./contracts/layer-sync.md) | ✅ Complete |
| Style engine contract | [contracts/style-engine.md](./contracts/style-engine.md) | ✅ Complete |
| Quickstart | [quickstart.md](./quickstart.md) | ✅ Complete |

**Next command**: `/speckit.tasks` to generate dependency-ordered `tasks.md`.
