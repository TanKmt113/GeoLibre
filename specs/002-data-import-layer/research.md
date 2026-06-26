# Research: Data Import & Layer Engine (Phase 2)

**Branch**: `002-data-import-layer` | **Date**: 2026-06-26

## R1 — Extend Phase 1 packages vs. new import package

**Decision**: Add **`@survey/import`** package for ImportManager, ImporterRegistry, FileDetector, ImportPipeline, GeoJSON utilities, and style definitions. Extend existing `@survey/core`, `@survey/map`, `@survey/workers`, `@survey/plugins`, and `apps/geolibre-survey` modules — no new app, no architecture replacement.

**Rationale**:
- Import is a cohesive domain (detection → worker parse → preview → layer build) deserving its own library boundary (FR-001, FR-003).
- Phase 1 packages already own state, map, workers, plugins; Phase 2 extends them rather than forking.
- Keeps `apps/geolibre-survey` as thin feature modules (import UI, attribute table, popups).

**Alternatives considered**:
- *All import logic in app* — rejected: untestable, blocks plugin `registerImporter()` reuse.
- *Mirror `@geolibre/core` import paths* — rejected: desktop uses DuckDB-WASM and Tauri I/O; surveying app is worker-first and browser-only per spec.

---

## R2 — Parser libraries per format (main thread forbidden)

**Decision**: Run parsers only inside **Vite Web Workers** (`type: "module"`). Libraries bundled per worker:

| Format | Worker library | Notes |
|--------|----------------|-------|
| GeoJSON | Native `JSON.parse` + `@survey/import` validators | Chunk large files via streaming NDJSON path when detected |
| TopoJSON | `topojson-client` | Convert to GeoJSON in worker before transfer |
| KML / GPX | `@tmcw/togeojson` | XML → GeoJSON in worker |
| CSV | `papaparse` | Delimiter + encoding detection; row streaming |
| Excel | `xlsx` (SheetJS) | Sheet list + header row; coordinate mapping in worker |

**Rationale**:
- Spec FR-004 mandates background parsing; MapLibre and React must never parse files on main thread.
- These libraries are mature, browser-compatible, and already used in geospatial web stacks.
- Per-format workers isolate bundle size (Excel worker only loads SheetJS when needed).

**Alternatives considered**:
- *Single mega import worker* — rejected: loads all parsers for every import; larger cold start.
- *DuckDB-WASM ST_Read* — explicitly out of scope Phase 2 (FR-045).

---

## R3 — Worker communication protocol

**Decision**: Extend `WorkerManager` with **`registerImportWorker(formatId, url)`** and a typed **Import Worker Protocol** (see `contracts/import-worker-protocol.md`). Messages: `detect`, `preview`, `parse`, `cancel`, `progress`, `preview-result`, `parse-result`, `error`.

Use **structured clone** for transferable `ArrayBuffer` file slices in progressive mode; full `File` passed only for files under **8 MB** threshold.

**Rationale**:
- Consistent with Phase 1 `postMessage` pattern; no Comlink dependency in Phase 2 (can wrap later).
- Cancel token per job ID satisfies SC-009.
- 8 MB threshold balances preview speed vs. memory (tunable via `ImportConfig`).

**Alternatives considered**:
- *Comlink RPC* — deferred: adds dependency; raw messages sufficient for finite import stages.
- *SharedArrayBuffer* — rejected: requires cross-origin isolation headers not guaranteed for all deployments.

---

## R4 — Feature data storage & large dataset strategy

**Decision**:
- **In-memory FeatureStore** (`Map<layerId, VectorLayerData>`) in `@survey/core` — not fully serialized to localStorage.
- Project persistence stores **layer metadata + style + source descriptor** (file name, import job id, feature count, bounds); re-import required after full browser data clear.
- **Chunked features**: `VectorLayerData.chunks: GeoJSON Feature[][]` with default chunk size **5,000** features.
- **Map display**: MapLibre `geojson` source per layer; for layers &gt; 50k features use `cluster` or load visible chunks via bbox filter (Phase 2 MVP: single source with promoteId; chunk swap on zoom for &gt;100k).

**Rationale**:
- localStorage quota (~5 MB) cannot hold millions of features (FR-040, FR-041).
- Chunking + virtual attribute table aligns with SC-004 (10k+ rows smooth scroll).
- Matches surveying workflow: session-heavy, file re-drop acceptable for Phase 2.

**Alternatives considered**:
- *IndexedDB persistence* — deferred to Phase 3; noted in data model as future `FeatureCache`.
- *Load entire GeoJSON into one MapLibre source* — rejected for large files; violates FR-041.

---

## R5 — MapLibre layer sync architecture

**Decision**: Add **`LayerSyncController`** in `@survey/map`:
- Subscribes to `useProjectStore.layers`, `FeatureStore`, `StyleStore`.
- For each visible vector layer: `map.addSource` / `addLayer` with generated style spec from `StyleDefinition`.
- `promoteId: 'id'` on GeoJSON sources for feature-state highlight/selection.
- **Fit bounds** via `@turf/bbox` on import complete (FR-022).
- **Interaction**: `queryRenderedFeatures` for click/hover; `mapbox-gl-draw`-style box select implemented with lightweight custom `BoxSelectControl` (no full draw dependency).

**Rationale**:
- Phase 1 `MapController` owns lifecycle; sync is separate concern (same pattern as `@geolibre/map` `MapController.syncLayers`).
- Feature-state highlighting avoids duplicate geometry layers.
- turf bbox is small, tree-shakeable.

**Alternatives considered**:
- *deck.gl for vectors* — rejected for Phase 2; MapLibre native GeoJSON sufficient.
- *Vector tiles generation in worker* — deferred; overkill for Phase 2 sizes.

---

## R6 — Attribute table virtual scroll

**Decision**: **`@tanstack/react-virtual`** in `AttributeTable` component; data windowed from active chunk in FeatureStore. Search/sort/filter run in worker for &gt;10k features (delegate to `import-worker` or lightweight `attribute-worker`).

**Rationale**:
- Industry standard virtual list; meets SC-004 (&lt;200 ms interaction).
- Worker-side filter avoids main-thread O(n) scans on large layers.

**Alternatives considered**:
- *AG Grid* — rejected: heavy dependency for Phase 2 scope.
- *Pagination only without virtual scroll* — rejected: fails FR-025 for 10k+ rows.

---

## R7 — Style system architecture

**Decision**: **`StyleDefinition`** + **`StyleResolver`** in `@survey/import` (or `@survey/core/styles`):
- Maps geometry type → MapLibre layer type (`circle`, `line`, `fill`, `symbol`).
- Default palette: 12 distinct hues (colorbrewer-inspired); random assign per new layer.
- User overrides stored on `LayerNode.metadata.style`.
- Label: `symbol` layer with `text-field` from configurable attribute key (default: first string property).

**Rationale**:
- FR-034/FR-035 require architecture without full editor; MapLibre style spec is the render target.
- Keeps style logic out of React components.

**Alternatives considered**:
- *Mapbox Style JSON editor* — out of scope per spec.
- *CSS-only styling* — rejected: cannot style GeoJSON per feature in MapLibre.

---

## R8 — Plugin importer registration

**Decision**: Extend `PluginContext` with **`registerImporter(registration: ImporterRegistration)`**. Built-in importers register at bootstrap same as plugins. `ImporterRegistry` merged view: builtins + plugin contributions.

**Rationale**:
- FR-003, SC-007; mirrors Phase 1 `registerToolbarButton` pattern.
- Reference plugin `hello-import` registers mock `.hgt` importer for contract test.

**Alternatives considered**:
- *Separate plugin manifest file per importer* — rejected: inconsistent with Phase 1 runtime registration.

---

## R9 — Future format stubs (Shapefile, FileGDB, GeoPackage)

**Decision**: Define **`BinaryFormatImporter`** interface in `@survey/import/interfaces` with `supported: false` placeholder registrations showing "Coming in Phase 3" in UI. No parser code.

**Rationale**:
- FR-007 satisfied without scope creep.
- UI can list formats grayed out for user education.

---

## R10 — Schema migration

**Decision**: Bump project **`schemaVersion` to `1.1.0`**:
- Add `folder` to `LayerType`.
- Extend vector `metadata` with typed `LayerSourceInfo`, `LayerStats`, `CrsInfo`.
- Add `style` sub-object on vector layers.
- Backward compatible read of `1.0.0` projects (default empty source info).

**Rationale**:
- FR-020 extends model; migration function in `project-serializer.ts`.

---

## R11 — Sample data & testing

**Decision**: Repository root **`sample-data/survey/`** with:
- `points.geojson`, `lines.geojson`, `polygons.geojson`
- `stations.csv` (UTF-8 + `stations-ansi.csv` Windows-1252)
- `coordinates.xlsx` (multi-sheet)
- `track.gpx`, `boundary.kml`, `regions.topojson`
- `invalid/` subfolder (empty, bad-json, wrong-encoding)

Tests: `tests/survey/import/*.test.ts`, `tests/survey/geo/*.test.ts`, e2e `e2e/survey/import.spec.ts`.

**Rationale**:
- FR-044, SC-003, SC-010.

---

## R12 — i18n & notifications

**Decision**: All import UI strings via **react-i18next** (`import.*`, `layer.*`, `attribute.*` keys). Import progress uses existing `NotificationStore` + `WorkerManager` job list with `type: "import"` extension on `WorkerJob`.

**Rationale**:
- FR-037; consistent with Phase 1 CLAUDE.md conventions.

---

## Resolved clarifications

| Topic | Resolution |
|-------|------------|
| Default CRS when missing | EPSG:4326 with warning toast |
| ANSI encoding | `TextDecoder('windows-1252')` fallback after UTF-8 failure |
| Progressive import threshold | 8 MB full read; above uses chunked ArrayBuffer slices |
| Attribute edit persistence | Session-only Zustand patch on FeatureStore |
| Raster import Phase 2 | GeoTIFF/PNG via browser ImageBitmap only if time permits; else stub metadata layer |
