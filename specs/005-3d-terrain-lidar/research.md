# Research: 3D Terrain, LiDAR, COG & Photogrammetry Platform (Phase 5)

**Branch**: `005-3d-terrain-lidar` | **Date**: 2026-06-26

## R1 — Scene engine (2D / 2.5D / 3D)

**Decision**: New package **`@survey/scene`** with `SceneManager` coordinating **MapLibre** camera (pitch, bearing, zoom, center) and a **`useSceneStore`** (Zustand). View modes: `2d` (pitch 0), `2.5d` (pitch 30–60, terrain on), `3d` (pitch free, deck overlay active). Camera bookmarks and view presets persist in project settings (schema 1.4.0). Compass/north reuse `@survey/map` `CompassControl`.

**Rationale**:
- Phase 1–4 already use MapLibre as the map core; extending camera state avoids a second scene graph (FR-001–FR-005).
- 2.5D uses MapLibre `TerrainControl` + raster-dem; full 3D adds deck.gl overlay (R2).
- Scene state is orthogonal to layer data — switching modes does not mutate FeatureStore.

**Alternatives considered**:
- *Three.js standalone viewer* — rejected: duplicates MapLibre investment, breaks layer sync.
- *Cesium viewer* — rejected: FR-042 excludes full Cesium runtime; bundle size.
- *Always-on deck.gl* — rejected: 2D vector editing and CAD workflows need MapLibre-first path.

---

## R2 — deck.gl integration strategy

**Decision**: Replace `packages/survey-map/src/deck-bridge.ts` stub with **`DeckOverlayController`** using `@deck.gl/mapbox` `MapboxOverlay`. Introduce **`DeckLayerPlugin`** interface in `@survey/plugins`; built-in plugins wrap: `GeoJsonLayer`, `PointCloudLayer`, `Tile3DLayer` (stub), `BitmapLayer`, `TerrainLayer`, `TextLayer`, `ScenegraphLayer`, `PolygonLayer`, `ScatterplotLayer`, `PathLayer`, `TripsLayer`. Registry mirrors Phase 4 importer plugin pattern.

**Rationale**:
- deck.gl 9.x already in `packages/survey-map` and `packages/plugins` (geolibre-desktop proven).
- MapboxOverlay interleaves with MapLibre layers for correct occlusion (FR-006–FR-007).
- Lazy `import()` of deck modules when user first enters 3D mode reduces initial bundle.

**Alternatives considered**:
- *MapLibre custom layers only* — rejected: no production PointCloudLayer/EDL path.
- *deck.gl-only map* — rejected: breaks Phase 2–4 vector layer sync and CAD editing.

---

## R3 — LiDAR parsing (LAS / LAZ / COPC / EPT)

**Decision**: **`@survey/lidar`** with **`lidar.worker.ts`**:
- **LAS**: `@loaders.gl/las` or `copc` lib for header + point batch reads.
- **LAZ**: `laz-perf` WASM decompress in worker (chunked points, 500k–1M per batch).
- **COPC**: `copc` npm for hierarchy + range reads over HTTP/local file.
- **EPT**: JSON manifest + binary `.laz`/`.las` tile fetch; octree keys from EPT spec.

Emit **`PointCloudBatch`** messages to main thread for GPU upload queue.

**Rationale**:
- Worker parse satisfies FR-029 and SC-004 (no UI block on 50 MB LAZ).
- COPC/EPT enable hundred-million-point scale without full download (FR-008, SC-003).
- loaders.gl LAS parser is maintained and worker-safe.

**Alternatives considered**:
- *Main-thread las-js* — rejected: freezes UI on files >5M points.
- *Server-side Potree converter* — rejected: FR-041 browser-only.
- *Custom LAS binary parser* — rejected: LAZ compression and COPC spec complexity.

---

## R4 — Point cloud rendering (LOD, EDL, picking)

**Decision**: **deck.gl `PointCloudLayer`** fed by **`OctreePointCloudLoader`** in `@survey/lidar`. LOD: screen-space error threshold selects octree nodes. **Frustum culling** via node bounds. **EDL**: deck.gl `PointCloudLayer` `material` extensions or post-process pass in `@survey/gpu`. **Picking**: deck `pickingRadius` + read back attributes from selected batch. **Clipping/section box**: deck `ClipExtension` + uniform bounds from `useLidarStore`.

**Rationale**:
- deck.gl PointCloudLayer is production-tested at 10M+ points with LOD (FR-011–FR-015).
- Octree built incrementally in worker; GPU upload via `@survey/gpu` upload queue.
- Reuses ASPRS classification color ramp in shader attributes.

**Alternatives considered**:
- *Potree viewer embed* — rejected: separate UI stack, hard to plugin-integrate.
- *Raw WebGL custom renderer* — rejected: months of engineering for EDL/picking.
- *MapLibre circle layer per point* — rejected: fails above ~100k points.

---

## R5 — COG / GeoTIFF streaming

**Decision**: **`@survey/raster`** uses **geotiff.js** for HTTP/local **range reads**, IFD/overviews, band metadata. Tile pyramid: compute tile bounds from map zoom + COG resolution; fetch only needed byte ranges. Display via **deck `BitmapLayer`** or adapted **`@developmentseed/deck.gl-geotiff`** tile path (patterns from `packages/plugins/maplibre-components.ts`). Cache keys in `@survey/cache`.

**Rationale**:
- geotiff.js is the de facto browser COG reader; supports BigTIFF with documented limits (FR-020–FR-022).
- deck.gl-geotiff already validated in geolibre-desktop COG plugin.
- Tile cache + scheduler shared with `@survey/tiles` (R7).

**Alternatives considered**:
- *Download entire GeoTIFF* — rejected: violates SC-002.
- *Titiler server proxy* — rejected: FR-041 no mandatory backend (optional user URL still OK).
- * GDAL WASM full stack* — rejected: bundle size and init time.

---

## R6 — Terrain (DEM / DTM / DSM)

**Decision**: **`@survey/terrain`** with **`TerrainEngine`**:
- **Display**: MapLibre `raster-dem` for global/base; local GeoTIFF DEM → quantized mesh tiles in worker → MapLibre custom terrain or deck `TerrainLayer` for high-res.
- **Derivatives**: hillshade, slope, aspect computed in **`terrain.worker.ts`** on sampled grid; contours via marching squares or Rust WASM slot.
- **Query/profile**: bilinear sample on cached DEM tile; profile resamples along LineString.

**Rationale**:
- MapLibre terrain mesh is mature for 2.5D (FR-016–FR-019).
- Local DEM analysis in worker avoids blocking (SC-005).
- Terrain analysis (viewshed) separate worker (R8).

**Alternatives considered**:
- *deck.gl TerrainLayer only* — rejected: weak integration with MapLibre 2D mode.
- *Server terrain tiles* — rejected: offline/local DEM is primary survey use case.

---

## R7 — Tile engine, streaming, and cache

**Decision**: **`@survey/tiles`** provides `TileScheduler` (priority queue, concurrency limit, prefetch halo), `TileLoader` (HTTP/file abstraction), cancel on viewport change. **`@survey/cache`** provides memory LRU + **IndexedDB** persistence with quota eviction (FR-028–FR-030). **`@survey/streaming`** patterns live inside tiles + workers (chunk loader, progressive render callbacks).

**Rationale**:
- Unified scheduler prevents COG, EPT, and terrain mesh from stampeding network (edge case: partial HTTP failures).
- IndexedDB enables SC-002 revisit performance.
- Eviction policy: LRU by bytes with priority boost for visible tiles.

**Alternatives considered**:
- *Per-module ad hoc fetch* — rejected: duplicate retry/backoff logic.
- *Memory-only cache* — rejected: poor COG revisit UX.
- *Service Worker cache* — rejected: complexity; IndexedDB sufficient for Phase 5.

---

## R8 — GPU resource manager and WebGPU readiness

**Decision**: **`@survey/gpu`** wraps WebGL2 buffer/texture pools used by deck.gl uploads and custom passes. **`FrameScheduler`** coordinates render passes; **`FpsMonitor`** feeds devtools. **`WebGpuBackend` interface** stub implements same `GpuResourceManager` contract for Phase 6+ (FR-031–FR-033).

**Rationale**:
- Centralized pools enable SC-009 memory pressure recovery (evict GPU buffers with LRU).
- Dynamic resolution: reduce deck `useDevicePixels` when FPS &lt; threshold.
- Interface-first WebGPU avoids premature wgpu dependency.

**Alternatives considered**:
- *deck.gl internal only* — rejected: no cross-layer eviction policy.
- *Implement WebGPU now* — rejected: browser support uneven; spec says "prepare".

---

## R9 — Raster analysis

**Decision**: **`raster.worker.ts`** evaluates band math (NDVI, NDWI, NDBI), raster calculator expressions (sandboxed AST, no `eval`), histogram on visible tile window. Results as **derived raster layer** (COG-backed temp in IndexedDB or in-memory tile cache).

**Rationale**:
- Worker keeps UI responsive for multispectral ops (FR-023, SC-004).
- Sandboxed expression parser prevents code injection (security gate).

**Alternatives considered**:
- *Main-thread pixel loops* — rejected: freezes on 4k×4k view.
- *Server GDAL* — rejected: FR-041.

---

## R10 — Terrain analysis (viewshed, watershed)

**Decision**: **`terrain-analysis.worker.ts`** implements viewshed (observer + radius + DEM grid), line-of-sight (Bresenham + sample), flow accumulation (D8) for watershed. Progress events via event bus; `AbortSignal` cancel. Output as temporary raster or vector layer.

**Rationale**:
- Grid algorithms are CPU O(n²) — must not run on main thread (SC-006).
- Rust WASM slot for future optimized viewshed (rust-bridge-3d contract).

**Alternatives considered**:
- *Turf-only* — rejected: no DEM grid sampling.
- *Precomputed server tiles* — rejected: local DEM workflow.

---

## R11 — Photogrammetry overlays

**Decision**: **`@survey/photogrammetry`** imports **GeoJSON/CSV** for flight lines, camera stations (position + omega/phi/kappa or quaternion), GCPs, tie points, footprints (polygons), mission boundary. No SfM processing — display-only QA layer (FR-024).

**Rationale**:
- Survey deliverables export metadata as GIS-friendly formats.
- Keeps Phase 5 scope bounded (no Agisoft/Pix4D integration).

**Alternatives considered**:
- *Parse native Agisoft XML only* — rejected: too vendor-specific for MVP; plugin slot later.
- *Full photogrammetry pipeline* — rejected: out of scope.

---

## R12 — 3D measurement and volume

**Decision**: **`@survey/measure3d`** extends Phase 4 measurement patterns. Pick 3D points via deck picking + terrain raycast. Volume/cut-fill: rasterize polygon on DSM grid in worker, sum ΔZ against reference plane. History stored in extended `SurveyMeasurement` types (schema 1.4.0).

**Rationale**:
- Reuses measure UI/UX from Phase 4 (FR-025–FR-026).
- Volume on grid is standard engineering approximation; document tolerance.

**Alternatives considered**:
- *Separate measurement app* — rejected: breaks unified survey workflow.
- *Exact TIN volume only* — deferred to Rust WASM mesh module.

---

## R13 — Rust WASM bridge extension

**Decision**: Extend **`@survey/wasm`** with module slots: `lidar`, `raster`, `terrain`, `mesh`, `contour`, `volume`. Phase 5 ships **TypeScript implementations** + **ping()** stubs identical to Phase 4 cogo pattern. `WasmBridge.pingEngines()` includes new ids.

**Rationale**:
- Spec FR-036 requires clear interfaces without blocking on Rust build.
- Proven pattern from Phase 3/4 COGO/topology bridges.

**Alternatives considered**:
- *Rust-first for viewshed* — rejected: delays MVP.
- *No WASM slots* — rejected: spec explicit.

---

## R14 — Export and Phase 6 stubs

**Decision**: Extend **`@survey/export`** for GeoTIFF write (geotiff.js or manual TIFF), PNG/JPEG viewport capture from deck+MapLibre canvas, PDF profiles via existing print/report patterns. **LAS/LAZ write**: interface only. **Phase 6 stubs** in `phase6-stubs.md`: full `Tile3DLayer` runtime, BIM/IFC, IoT, collaboration.

**Rationale**:
- Export reuses Phase 4 print/report infrastructure.
- LAZ encoding complexity deferred per spec assumptions.

**Alternatives considered**:
- *Full LAZ writer in Phase 5* — rejected: compression library integration risk.
- *Implement 3D Tiles runtime* — rejected: FR-042.

---

## R15 — Testing and sample data strategy

**Decision**: Sample data under `sample-data/survey/lidar/` (synthetic small LAS + COPC manifest pointing to public Hobu sample), `raster/` (small COG &lt;50 MB), `terrain/` (DEM + reference profile JSON), `photogrammetry/` (GeoJSON flight mission). CI uses mocked HTTP range for large COG tests; optional manual benchmark job for 10M point cloud.

**Rationale**:
- Git LFS avoided for huge files; public COPC URLs for integration tests.
- Unit tests cover parsers/scheduler math; e2e covers mode switch + COG layer add.

**Alternatives considered**:
- *Commit 10 GB COG to repo* — rejected: impractical.
- *Skip LiDAR e2e* — rejected: SC-007 usability requires smoke path.
