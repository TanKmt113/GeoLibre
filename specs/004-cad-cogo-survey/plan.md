# Implementation Plan: CAD, COGO & Survey Professional Suite (Phase 4)

**Branch**: `004-cad-cogo-survey` | **Date**: 2026-06-26 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/004-cad-cogo-survey/spec.md`

## Summary

Phase 4 extends GeoLibre Survey into a **professional browser-based CAD/COGO suite** for Vietnamese cadastral engineers. It delivers **production DXF import/export** (R12–2007, full entity symbology), **DWG adapter architecture** (pluggable backends, no single-vendor lock-in), a **unified COGO engine**, **survey measurement tools**, **parcel editor**, **JSTS-backed topology engine**, **AutoCAD-style snapping**, **CAD map editing** (trim/extend/fillet/etc.), **CAD layer manager**, **dynamic labels**, **symbol library + project templates**, **print layout → PDF**, and **survey reports** (PDF/Excel/CSV). All heavy work runs in the existing **worker pool**; engines expose **Rust/WASM-ready interfaces** (`@survey/wasm`). **LiDAR** (LAS/LAZ/EPT/COPC) and **COG/GeoTIFF** remain **interface stubs only** for Phase 5. Schema bump to **1.3.0**.

Technical approach: seven new packages (`@survey/cad`, `@survey/cogo`, `@survey/topology`, `@survey/snap`, `@survey/parcel`, `@survey/print`, `@survey/reports`); extend `@survey/geometry`, `@survey/export`, `@survey/core`, `@survey/workers`, `@survey/map`, `@survey/plugins`; dedicated `cad`, `cogo`, `topology` workers in app; sample data under `sample-data/survey/cad/`, `cogo/`, `parcel/`.

## Technical Context

**Language/Version**: TypeScript 5.x / 6.x, Node 22+, React 19; Rust (optional WASM modules — bridge contracts extended, not required for MVP)  
**Primary Dependencies**: `dxf-parser` (DXF read), custom DXF writer module, `jsts` / `@turf/turf` (topology bridge), existing Phase 3 stack (MapLibre, DuckDB-WASM, Zustand, Flatbush, proj4/VN-2000, worker pool, command bus)  
**Storage**: localStorage project metadata (schema **1.3.0**); DuckDB for attributes; FeatureStore for map sync; session measurement history; optional IndexedDB for large CAD import checkpoints  
**Testing**: Node test runner + tsx (`tests/survey/cad/`, `cogo/`, `topology/`, `snap/`, `parcel/`); Playwright `e2e/survey/cad-cogo.spec.ts`  
**Target Platform**: Modern desktop browsers (Chromium primary); 8 GB+ RAM for large DXF (50k+ entities)  
**Project Type**: Web application (npm workspaces monorepo extension)  
**Performance Goals**: DXF import 50 MB <2 min with progress (SC-001); COGO reference suite 5 mm tolerance (SC-003); topology union on 1k polygons without UI freeze; snap acquisition <16 ms perceived latency  
**Constraints**: Extend Phase 1–3 only; no backend for core features; DWG via adapters only; no LiDAR/COG/terrain/BIM production code; metric + VN-2000 primary  
**Scale/Scope**: 12 user stories; 7 new packages; ~35 new app modules; 3+ new worker types; 20 functional modules mapped to implementation

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| Constitution ratified | ⚠️ N/A | Template-only; interim gates from `CLAUDE.md` + spec |
| Extend existing architecture | ✅ PASS | Plugin + worker pool + command bus unchanged |
| Library-first / module isolation | ✅ PASS | cad, cogo, topology, snap, parcel, print, reports isolated |
| Test coverage for contracts | ✅ PASS | Unit tests per engine + DXF round-trip + COGO vectors |
| No secrets in repo | ✅ PASS | Cloud DWG adapter keys user-supplied only |
| i18n for user strings | ✅ PASS | `cad.*`, `cogo.*`, `parcel.*`, `snap.*`, `print.*`, `report.*` |
| No console.log in production | ✅ PASS | `@survey/core` logger |
| Branch workflow | ✅ PASS | `004-cad-cogo-survey` |
| Security: validate inputs | ✅ PASS | COGO input validation; DWG cloud opt-in consent |
| Worker-only heavy compute | ✅ PASS | DXF parse, topology, COGO batch in workers |
| Plugin extensibility | ✅ PASS | DWG adapters, symbols, report templates via plugins |

**Post-design re-check**: All gates pass. JSTS adds ~500 KB — acceptable; lazy-loaded in topology worker (research R2). DXF parser runs in dedicated worker with streaming entity batches (research R1).

## Project Structure

### Documentation (this feature)

```text
specs/004-cad-cogo-survey/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── cad-engine.md
│   ├── dwg-adapter.md
│   ├── cogo-engine.md
│   ├── topology-engine.md
│   ├── snap-engine.md
│   ├── parcel-editor.md
│   ├── map-editor.md
│   ├── print-engine.md
│   ├── survey-report.md
│   ├── label-engine.md
│   ├── lidar-raster-stubs.md
│   └── rust-bridge.md
└── tasks.md             # (/speckit.tasks)
```

### Source Code (repository root)

```text
sample-data/survey/
├── cad/                           # DXF fixtures R12/2000/2004/2007, round-trip vectors
├── cogo/                          # Traverse, resection, intersection test vectors
├── parcel/                        # Cadastral polygons for split/merge/topology
└── topology/                      # Invalid/repair seed geometries

packages/survey-cad/               # NEW
packages/survey-cogo/              # NEW
packages/survey-topology/          # NEW
packages/survey-snap/              # NEW
packages/survey-parcel/            # NEW
packages/survey-print/             # NEW
packages/survey-reports/           # NEW

packages/survey-export/src/writers/dxf.ts   # extend: production DXF writer
packages/survey-core/src/store/           # cad-store, cogo-store, editor-store
packages/survey-map/src/                  # snap-overlay, edit-overlay, label-controller

apps/geolibre-survey/src/modules/
├── cad/ | cogo/ | survey/ | parcel/ | editor/
├── labels/ | symbols/ | templates/ | print/

apps/geolibre-survey/src/workers/
├── cad/cad.worker.ts
├── cogo/cogo.worker.ts
└── topology/topology.worker.ts

tests/survey/cad| cogo| topology| snap| parcel/
e2e/survey/cad-cogo.spec.ts
```

**Structure Decision**: Seven new domain packages; CAD/DXF logic isolated in `@survey/cad`; COGO and topology separate for WASM swap; UI modules under `apps/geolibre-survey/src/modules/` by workflow; workers colocated in app (Vite bundle pattern from Phase 2/3).

## Implementation Phases (for /speckit.tasks)

| Phase | Focus | Key deliverables |
|-------|-------|------------------|
| P0 | Scaffold | Packages, deps, schema 1.3.0, sample-data/cad, worker protocols |
| P1 | DXF import | cad.worker, entity mapper, CAD layer tree, style metadata |
| P2 | DXF export | DXF writer, round-trip tests, export wizard format |
| P3 | DWG adapters | Adapter registry, stub + test adapter, UI routing |
| P4 | COGO | CogoEngine, operations, workspace UI, worker offload |
| P5 | Survey tools | Measure toolbar, history, profile/cross-section |
| P6 | Snap + editor | SnapEngine, edit commands, command bus integration |
| P7 | Topology + parcel | JSTS engine, split/merge, topology validation |
| P8 | CAD layers + symbols | Layer manager, symbol library, templates |
| P9 | Labels + print | Label rules, print composer, PDF export |
| P10 | Reports | Report engine, PDF/Excel/CSV templates |
| P11 | Stubs + WASM | LiDAR/COG interfaces, extend rust-bridge |
| P12 | Polish | i18n vi/en, e2e, CI, quickstart |

## Complexity Tracking

| Decision | Why | Simpler alternative rejected |
|----------|-----|------------------------------|
| 7 new packages | CAD, COGO, topology, snap, parcel, print, reports are distinct domains | Single `@survey/cad-suite` becomes unmaintainable at 20 modules |
| JSTS in worker | Polygon ops on cadastral data are CPU-heavy | Turf-only insufficient for robust repair/validation (research R2) |
| DXF read/write split | Parser lib mature; writer needs VN-2000/metric control | Single library does not cover export fidelity (research R1) |
| DWG adapter registry | Vendor lock-in unacceptable per spec | Hard-coded LibreDWG only fails enterprise deployments |
| Extend export package for DXF | Phase 3 stub exists; wizard UX already built | Duplicate export UI |

## Artifacts Generated

| Artifact | Path | Status |
|----------|------|--------|
| Research | [research.md](./research.md) | ✅ Complete |
| Data model | [data-model.md](./data-model.md) | ✅ Complete |
| Contracts | [contracts/](./contracts/) | ✅ 12 files |
| Quickstart | [quickstart.md](./quickstart.md) | ✅ Complete |

**Next command**: `/speckit.tasks` to generate dependency-ordered `tasks.md`.
