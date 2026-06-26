# Research: CAD, COGO & Survey Professional Suite (Phase 4)

**Branch**: `004-cad-cogo-survey` | **Date**: 2026-06-26

## R1 — DXF import library and streaming strategy

**Decision**: Use **`dxf-parser`** (pure JS) in **`cad.worker.ts`** with **chunked entity emission** (batch 2,000 entities per postMessage). Map entities to internal `GeoFeature` + `CadEntityMetadata` via `@survey/cad/entity-mapper.ts`. Support versions R12, 2000, 2004, 2007 by normalizing to a common entity model.

**Rationale**:
- Mature community parser; worker-safe; no native bindings.
- Streaming batches avoid holding 100k+ entities in main-thread memory (FR-190, SC-009).
- Writer kept separate for export fidelity (metric units, VN-2000, layer table).

**Alternatives considered**:
- *three.js DXF loader* — rejected: rendering-focused, weak attribute/layer model.
- *Server-side conversion* — rejected: FR-005 offline-first.
- *Full custom parser* — rejected: high maintenance for 4 DXF versions.

---

## R2 — Topology engine (JSTS vs Turf)

**Decision**: New package **`@survey/topology`** wraps **JSTS** (`jsts` npm) behind `TopologyEngine` interface. Run in **`topology.worker.ts`** when input exceeds 50 features or polygon complexity threshold. Keep **`@survey/geometry`** (Turf) for lightweight measure/buffer on map UI.

**Rationale**:
- Parcel split/merge, polygon repair, and robust validation need JTS-grade topology (FR-070–FR-072).
- Turf `unkinkPolygon`/`union` insufficient for cadastral repair workflows.
- Interface allows future Rust topology WASM (rust-bridge contract).

**Alternatives considered**:
- *Turf only* — rejected: weak polygon repair and validation reporting.
- *clipper-lib* — rejected: polygon clipping only, not full JSTS feature set.
- *Main-thread JSTS* — rejected: large parcel layers freeze UI.

---

## R3 — DXF export writer

**Decision**: Implement **`@survey/cad/dxf/writer.ts`** (structured writer) integrated with **`@survey/export`** DXF format path. Write HEADER ($INSUNITS=6 metric), TABLES (LAYER, LTYPE), ENTITIES (POINT, LINE, LWPOLYLINE, TEXT, INSERT), and EOF. Coordinates written in export CRS (VN-2000 default).

**Rationale**:
- Full control over units, extents, and layer symbology (FR-020–FR-023).
- `dxf-parser` is read-only; no single npm writer meets AutoCAD round-trip QA.

**Alternatives considered**:
- *Maker.js DXF export* — rejected: CNC-oriented, weak GIS layer model.
- *Convert via GeoJSON only* — rejected: loses CAD layer/linetype fidelity.

---

## R4 — DWG adapter architecture

**Decision**: **`DwgAdapterRegistry`** in `@survey/cad/dwg/` with interface `{ id, label, capabilities, import(file), export(layer), probe() }`. Phase 4 ships:
1. **`stub-adapter`** — returns structured "not configured" error.
2. **`test-adapter`** — in-memory round-trip for CI.
3. **Plugin slot** for `libredwg-wasm`, `oda-cloud`, `cloud-converter` adapters (documented, not bundled).

**Rationale**:
- Spec FR-030–FR-033 forbids single-vendor lock-in.
- Browser-native DWG parsing is immature; conversion-as-a-service is optional opt-in.

**Alternatives considered**:
- *Bundle LibreDWG WASM immediately* — rejected: build complexity, license review, not required for Phase 4 MVP.
- *Reject DWG entirely* — rejected: spec requires adapter architecture.

---

## R5 — COGO implementation strategy

**Decision**: **`@survey/cogo`** implements survey formulas in TypeScript with **decimal.js** or native `number` + documented precision limits. Operations run in **`cogo.worker.ts`** for batches &gt;100 points. Results exposed via unified `CogoEngine.run(op, input)`.

**Rationale**:
- COGO operations are well-defined deterministic math; JS sufficient for 5 mm SC-003 at municipal scales.
- Worker offload for traverse adjustment on large point sets.
- `CogoEngine` interface matches `@survey/wasm` `cogo` module slot for future Rust.

**Alternatives considered**:
- *Rust WASM first* — rejected: delays P1 COGO stories; bridge prepared instead.
- *Spreadsheet export only* — rejected: not interactive field workflow.

---

## R6 — Snapping architecture

**Decision**: **`@survey/snap`** builds on **`@survey/spatial`** (Flatbush) for vertex/edge index plus runtime **snap tolerance** (default 0.5 m grid-adjustable). Modes: vertex, edge, midpoint, endpoint, intersection, grid, angle, distance. **Dynamic guides** rendered via `@survey/map/snap-overlay.ts`.

**Rationale**:
- Reuses Phase 3 spatial index investment (FR-080–FR-082).
- Sub-16 ms hit test at 50k vertices with Flatbush (Phase 3 validated).

**Alternatives considered**:
- *MapLibre built-in snap* — rejected: insufficient CAD modes.
- *Reindex per mousemove* — rejected: performance.

---

## R7 — Parcel editing and command bus

**Decision**: **`@survey/parcel`** implements split/merge/adjust as **command bus mutations** (`createSplitParcelCommand`, etc.) with **topology guard** pre-commit. Integrates `SnapEngine` and `TopologyEngine.validate`.

**Rationale**:
- Spec FR-060–FR-062 require undo/redo — command bus is Phase 1 pattern.
- Topology check before commit prevents illegal cadastral state.

---

## R8 — Print layout and PDF export

**Decision**: **`@survey/print`** composes layouts in React (map frame, north arrow, scale bar, legend, grid, title block). PDF via **`pdf-lib`** embedding rendered map snapshot (canvas) + vector overlay elements.

**Rationale**:
- Pure client-side PDF (FR-140–FR-141); no server render farm.
- A3/A4 standard sizes map to page dimensions in mm.

**Alternatives considered**:
- *Browser print dialog only* — rejected: no title block/legend control.
- *Server PDF* — rejected: offline constraint.

---

## R9 — Survey reports

**Decision**: **`@survey/reports`** generates structured reports from DuckDB queries + COGO results. PDF via pdf-lib; Excel/CSV reuse `@survey/export` writers. Templates: coordinate table, bearing table, traverse, area, parcel, consolidated.

**Rationale**:
- Report data already in analytical store and COGO store (FR-150–FR-152).
- Consistent with Phase 3 export patterns.

---

## R10 — Labels and symbols

**Decision**: **Labels** via MapLibre symbol layers + rule engine in `@survey/map/label-controller.ts` (scale range, priority, collision hide). **Symbols** as plugin-registerable SVG/icon definitions in `@survey/core` symbol registry; map renders as point symbols with rotation/scale handles.

**Rationale**:
- MapLibre native collision with `text-allow-overlap` / layer filtering for declutter.
- Plugin extensibility for custom survey glyphs (FR-110, FR-100).

---

## R11 — LiDAR and COG (Phase 5 prep)

**Decision**: Define **`PointCloudLayerStub`** and **`RasterServiceStub`** interfaces in `@survey/core/interfaces/stubs.ts` with `ping()` returning `{ status: "stub" }`. No workers, no deck.gl point cloud in Phase 4.

**Rationale**:
- Spec FR-160, FR-170, FR-210 explicitly defer implementation.
- Phase 3 rust-bridge pattern repeated for loader slots.

---

## R12 — Schema 1.3.0 migration

**Decision**: Bump **`PROJECT_SCHEMA_VERSION` to `1.3.0`**. Add: `CadLayerMetadata`, `LayerStateSnapshot`, `CogoJobSummary`, `MeasurementRecord` (optional session persist off by default), `PrintLayout` snapshot, `SymbolDefinition` refs.

**Rationale**:
- CAD layer freeze/lock/state must persist in project (FR-130–FR-131).
- Backward compatible deserialize from 1.2.0 with defaults.
