# Research: Geospatial Processing Engine (Phase 3)

**Branch**: `003-geospatial-processing-engine` | **Date**: 2026-06-26

## R1 — DuckDB-WASM integration pattern

**Decision**: Use **`@duckdb/duckdb-wasm`** (same major line as desktop GeoLibre `1.33.x`) in a **dedicated DuckDB Web Worker**. `DatabaseManager` in `@survey/duckdb` owns worker lifecycle, lazy-init on first analytical need, and exposes `QueryService` + `TableProvider` to the app.

**Rationale**:
- Spec FR-001–FR-004 require SQL on CSV/Excel/GeoJSON without loading full datasets into React memory.
- Desktop app already validates DuckDB-WASM + spatial extension patterns; surveying app reuses proven bundle choice.
- Worker isolation keeps 20+ MB WASM off main thread (SC-010).

**Alternatives considered**:
- *sql.js* — rejected: weaker analytics, no spatial extension path.
- *Main-thread DuckDB* — rejected: violates FR-045 and risks UI freeze.
- *IndexedDB-only pagination* — rejected: no ad-hoc SQL (FR-002).

---

## R2 — Attribute table SQL pagination

**Decision**: Attribute table requests pages via **`TableProvider.getPage({ sql, offset, limit, orderBy })`** where `sql` is a safe WHERE fragment built from UI filters (parameterized). Virtual scroll asks for row windows; total count via `SELECT COUNT(*) FROM ... WHERE ...`.

**Rationale**:
- Matches spec US-1 server-style pagination executed client-side.
- Reuses DuckDB query planner instead of in-memory array filters on FeatureStore chunks.
- Export filtered results = same SQL wrapper → `COPY` or `SELECT` to export writer.

**Alternatives considered**:
- *Client-side filter on FeatureStore chunks* — rejected at scale (Phase 2 limit).
- *Full materialized view per filter* — rejected: memory churn; cache only last N queries (ResultCache).

---

## R3 — PROJ WASM vs proj4js for coordinate transforms

**Decision**: **Phase 3 ships proj4js in transform worker** for batch jobs with **chunked processing** (5,000–10,000 points per chunk). Define **`ProjectionProvider` interface** matching future PROJ WASM (`transform`, `batchTransform`, `loadDefinition`, `loadGridShift`). `@survey/wasm` loads stub/real `coordinate` module without UI changes.

**Rationale**:
- PROJ WASM build pipeline is non-trivial; spec allows JS implementation behind interface (FR-016, FR-040).
- proj4js sufficient for office QA transforms; grid-shift deferred (FR-015).
- Chunking satisfies SC-002 without blocking on WASM.

**Alternatives considered**:
- *Wait for PROJ WASM* — rejected: delays P1 coordinate stories.
- *proj4js on main thread* — rejected: 1M points would freeze UI.

---

## R4 — VN-2000 projection library data model

**Decision**: Store definitions in **`packages/survey-coords/data/vn2000-zones.json`**: array of `{ id, provinceCode, provinceName, zoneType: "3" | "6", centralMeridian, falseEasting, falseNorthing, scaleFactor, ellipsoid, datum, epsg? }`. Load into `ProjectionRegistry` at bootstrap; plugins may `registerProjection()` extensions.

**Rationale**:
- Spec FR-010–FR-011 require 63 provinces, 3°/6° zones, easy updates when TNMT publishes changes.
- JSON diff-friendly; no code change for parameter updates.
- Matches surveying engineer mental model (pick province + zone type).

**Alternatives considered**:
- *Hard-coded TypeScript* — rejected: unmaintainable for 126+ zone rows.
- *Fetch from remote API* — rejected: offline-first, no backend (FR-046).

---

## R5 — Batch transform checkpoint / resume

**Decision**: **IndexedDB** store `processing-checkpoints` keyed by `jobId` with `{ cursor, successCount, failureLog[] }`. Resume reads cursor and skips completed slice. Cancel clears checkpoint optionally (user choice: discard vs resume later).

**Rationale**:
- Spec FR-013 and SC-009 require resume after interrupt.
- Assumption: private browsing may not support resume — documented in spec.

**Alternatives considered**:
- *localStorage* — rejected: quota too small for failure logs.
- *In-memory only* — rejected: fails resume after tab reload.

---

## R6 — Shapefile library choice

**Decision**: Use **`shpjs`** (or `shapefile` npm package) in **`shapefile.worker.ts`**; parse SHP/SHX/DBF from `ArrayBuffer` or extracted ZIP entries. PRJ text → `ProjectionRegistry.lookupFromWkt()`.

**Rationale**:
- Pure JS, worker-safe, widely used in web GIS.
- Spec FR-026–FR-028; integrates with existing import pipeline (preview → confirm → layer).

**Alternatives considered**:
- *DuckDB ST_Read shapefile* — deferred: requires spatial extension + file virtual FS setup; can unify in Phase 3.1.
- *Backend conversion* — rejected: FR-046.

---

## R7 — Geometry engine (Turf.js)

**Decision**: **`@survey/geometry`** wraps **Turf.js** modules behind `GeometryEngine` interface. Each operation runs in **`geometry.worker.ts`** when input exceeds threshold (e.g. >100 features or polygon >500 vertices).

**Rationale**:
- Spec FR-018–FR-020; Turf is browser-standard, matches desktop patterns.
- Interface allows WASM swap via `@survey/wasm` bridge.

**Alternatives considered**:
- *JSTS* — heavier; Turf covers required ops.
- *Main-thread Turf* — rejected for large inputs.

---

## R8 — Spatial index (Flatbush vs RBush)

**Decision**: **`flatbush`** static index per layer revision; rebuild on `featureRevision` change. Store in `@survey/spatial`; expose viewport query, bbox search, nearest (k=1).

**Rationale**:
- Flatbush is compact, fast for bulk-loaded point/rect data; no dependencies.
- Spec FR-021–FR-022; SC-005 latency target.

**Alternatives considered**:
- *RBush* — better for frequent inserts; layers change less often than queries in Phase 3.
- *MapLibre queryRenderedFeatures only* — insufficient for off-screen nearest search.

---

## R9 — Worker pool and task priority

**Decision**: Extend **`WorkerManager`** with pool config `{ maxConcurrent: 2 }`, priority queue (high/normal/low), shared protocol in `processing-protocol.ts`. Import workers remain separate; DuckDB single instance per session.

**Rationale**:
- Spec FR-034–FR-035, SC-010; prevents CPU thrashing when import + batch transform run together.

**Alternatives considered**:
- *Unlimited workers* — rejected: memory pressure from multiple WASM instances.
- *Single worker for everything* — rejected: DuckDB blocks long SQL if shared with transforms.

---

## R10 — FeatureStore ↔ DuckDB synchronization

**Decision**: On layer import/confirm, **register table** in DuckDB (`CREATE TABLE layer_<id> AS ...` from GeoJSON/CSV load). **FeatureStore** receives map display subset or full features for layers under feature-count threshold (<10k); above threshold, map uses clustered/binned view + spatial index while attributes come only from DuckDB.

**Rationale**:
- Bridges Phase 2 map sync with Phase 3 analytics without rewriting LayerSyncController entirely.
- Large layers: map shows representative geometry; attributes always via SQL.

**Alternatives considered**:
- *DuckDB only, drop FeatureStore* — rejected: breaks Phase 2 selection sync short-term.
- *Duplicate all features in both* — rejected: violates FR-037 memory goals.

---

## R11 — Export streaming

**Decision**: Export jobs run in worker; **GeoJSON/CSV** stream via chunked `SELECT ... LIMIT/OFFSET`; **Excel** batch sheets under row cap (1M rows → warn/split). Wizard captures scope SQL.

**Rationale**:
- FR-031–FR-033; avoids materializing million-row strings on main thread.

**Alternatives considered**:
- *Single JSON.stringify* — rejected for large exports.

---

## R12 — CRS detection heuristics

**Decision**: **`CrsDetector`** pipeline: (1) parse EPSG/CRS from file metadata (GeoJSON `crs`, PRJ WKT, `.prj` sidecar); (2) range heuristics — Vietnam bbox for lon/lat vs VN-2000 easting/northing ranges; (3) confidence score; if &lt;0.8 → wizard.

**Rationale**:
- FR-023–FR-025, SC-004; prevents silent WGS84 default from Phase 2 when wrong.

**Alternatives considered**:
- *Always wizard* — poor UX for known EPSG files.
- *Never wizard* — dangerous for shapefiles without PRJ.

---

## R13 — Schema version bump

**Decision**: **`PROJECT_SCHEMA_VERSION` → `1.2.0`**: add `layer.metadata.crsAssignment`, `processingJobs[]` audit snapshot (optional), `duckdbTableId` per layer.

**Rationale**: Persist CRS wizard choices and layer↔table binding across sessions.

---

## R14 — Developer tools scope

**Decision**: Dev panels behind **Settings → Developer** flag (default off): DuckDB console (read-only SQL default), worker monitor, projection viewer, performance/memory overlay.

**Rationale**: FR-043; avoids cluttering surveying engineer UI.

---

## Resolved clarifications

All Technical Context items resolved — no NEEDS CLARIFICATION remain for planning.
