# Feature Specification: 3D Terrain, LiDAR, COG & Photogrammetry Platform (Phase 5)

**Feature Branch**: `005-3d-terrain-lidar`  
**Created**: 2026-06-26  
**Status**: Draft  
**Input**: User description: "Phase 5 — Extend GeoLibre on the Phase 4 codebase into a professional browser-based 3D WebGIS platform for surveying, cadastral, planning, infrastructure, and field survey engineers. Deliver in-browser processing and visualization of large-scale 3D data: scene engine (2D/2.5D/3D), deck.gl-based visualization layers, LiDAR (LAS/LAZ/COPC/EPT), point cloud rendering at hundred-million-point scale, DEM/DTM/DSM terrain, COG streaming, raster analysis, photogrammetry overlays, 3D measurement, terrain analysis, tile/streaming/cache/GPU resource management, 3D layer manager, analysis workspace, Rust WASM-ready bridges, export, and developer performance tools. All capabilities integrate through existing plugin architecture, worker pool, command bus, event bus, and Rust bridge without replacing Phase 1–4 foundations. Exclude BIM, IFC, digital twin, IoT, full Cesium 3D Tiles runtime, AI assistant, cloud collaboration, and multi-user editing (interfaces only for Phase 6)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Switch Between 2D, 2.5D, and 3D Views (Priority: P1)

A survey engineer works on the same project in plan view (2D), oblique terrain view (2.5D), and full 3D perspective. They toggle view mode, adjust camera (pan, zoom, rotate, tilt), use compass and north indicator, save camera bookmarks, and switch between perspective and orthographic projection without losing layers, measurements, or selection state.

**Why this priority**: Unified 2D/3D navigation is the foundation for every 3D workflow. Without seamless mode switching, downstream LiDAR and terrain features cannot be adopted in daily work.

**Independent Test**: Load a project with vector and raster layers; switch 2D ↔ 3D repeatedly; verify all layers remain visible, camera restores from bookmark, and north orientation is consistent.

**Acceptance Scenarios**:

1. **Given** an open project with active layers, **When** the user switches from 2D to 3D, **Then** all layer visibility and opacity settings are preserved.
2. **Given** a 3D scene, **When** the user activates a saved camera bookmark, **Then** the viewport restores position, bearing, pitch, and projection within one interaction.
3. **Given** any view mode, **When** the user uses scene navigation controls, **Then** pan, zoom, rotate, and tilt respond smoothly without freezing the interface.
4. **Given** a 3D view with fog and lighting enabled, **When** the user toggles lighting or fog, **Then** depth perception updates immediately without reloading data.
5. **Given** a view preset (top, north, oblique), **When** selected, **Then** the camera animates or snaps to the preset orientation.

---

### User Story 2 - Stream and View Large COG Imagery (Priority: P1)

A remote sensing analyst opens a multi-gigabyte Cloud Optimized GeoTIFF over HTTP. Only the visible map extent and appropriate resolution level are requested. They inspect band metadata, histogram, statistics, no-data values, and compression info without downloading the entire file.

**Why this priority**: COG is the standard for large aerial and satellite imagery. Browser-native range reads unlock photogrammetry and planning workflows without desktop GIS or server-side tiling.

**Independent Test**: Open a COG larger than available device memory; pan and zoom across the extent; verify progressive image quality, no full-file download, and responsive UI.

**Acceptance Scenarios**:

1. **Given** a valid COG URL or local file, **When** added as a layer, **Then** an overview or low-resolution preview appears before full-resolution tiles load.
2. **Given** pan and zoom operations, **When** the user moves the viewport, **Then** only tiles intersecting the view at the appropriate pyramid level are requested.
3. **Given** a multi-band COG, **When** the user opens layer metadata, **Then** band count, data type, no-data, and georeferencing are displayed.
4. **Given** a BigTIFF or compressed COG, **When** opened, **Then** the system reports compatibility or a specific error without crashing the tab.
5. **Given** repeated visits to the same area, **When** the user returns, **Then** previously fetched tiles load from cache faster than the initial request.

---

### User Story 3 - Display Terrain from DEM, DTM, and DSM (Priority: P1)

An infrastructure engineer loads elevation models to visualize terrain mesh, hillshade, slope, aspect, and contours. They query elevation at a point, draw a terrain profile along a line, and view terrain statistics for a selected area.

**Why this priority**: Terrain context is required for survey design, cut/fill planning, and validating LiDAR against ground models.

**Independent Test**: Load a sample DEM; enable terrain visualization; click for elevation; draw a profile line and compare against reference elevation values.

**Acceptance Scenarios**:

1. **Given** a DEM, DTM, or DSM source, **When** added as a terrain layer, **Then** a continuous terrain surface renders in 2.5D or 3D view.
2. **Given** terrain visualization, **When** hillshade, slope, or aspect mode is selected, **Then** the terrain coloring updates to reflect the chosen derivative.
3. **Given** a user-drawn profile line, **When** terrain profile is requested, **Then** a chart of distance vs elevation is produced from the terrain model.
4. **Given** a click on the terrain surface, **When** elevation query runs, **Then** elevation and coordinates are shown in the project CRS.
5. **Given** contour extraction is requested for a terrain layer, **When** parameters are set, **Then** contour lines appear at the specified interval.

---

### User Story 4 - Visualize Large LiDAR Point Clouds (Priority: P1)

A surveyor loads LAS or LAZ point cloud data (local file or COPC/EPT stream). Hundreds of millions of points render with level-of-detail, frustum culling, and progressive streaming. They color points by classification, elevation, intensity, or RGB; adjust point size; enable eye-dome lighting; and pick individual points.

**Why this priority**: LiDAR is the primary 3D survey deliverable. Professional adoption depends on smooth interaction with massive point sets entirely in the browser.

**Independent Test**: Load a benchmark point cloud (≥10 million points, stretch goal 100M+ with LOD); navigate, change color mode, pick a point, and verify classification and coordinates.

**Acceptance Scenarios**:

1. **Given** a LAS or LAZ file, **When** imported, **Then** points appear progressively with a loading indicator and do not block the UI.
2. **Given** a COPC or EPT endpoint, **When** connected, **Then** only visible octree nodes stream into the viewer.
3. **Given** an active point cloud, **When** the user selects color-by classification, **Then** points render with standard classification colors where available.
4. **Given** a dense point cloud, **When** the user orbits the scene, **Then** frame rate remains interactive through LOD and culling (no prolonged UI freeze).
5. **Given** point picking enabled, **When** the user clicks a point, **Then** attributes (elevation, intensity, classification, return number, GPS time where present) are displayed.

---

### User Story 5 - Manage 3D Layers and Visualization Types (Priority: P2)

The engineer manages terrain, point cloud, raster, mesh, and placeholder 3D tile layers from a unified 3D layer manager. They control visibility, opacity, LOD aggressiveness, clipping box, section box, color mode, lighting, and elevation offset per layer.

**Why this priority**: Multi-source 3D projects (orthophoto + DSM + LiDAR) require per-layer controls comparable to desktop GIS/CAD layer managers.

**Independent Test**: Add terrain, COG, and point cloud layers; toggle visibility and opacity independently; apply a clipping box to LiDAR only; verify other layers remain unaffected.

**Acceptance Scenarios**:

1. **Given** multiple 3D layer types, **When** the user opens the 3D layer manager, **Then** each layer shows type, name, visibility, and opacity controls.
2. **Given** a point cloud layer, **When** clipping box is enabled, **Then** only points inside the box render.
3. **Given** a terrain layer, **When** elevation offset is adjusted, **Then** the surface shifts vertically without re-importing data.
4. **Given** a section box on a point cloud, **When** activated, **Then** a cross-section or slice view is available in the analysis workspace.
5. **Given** layer reordering, **When** the user changes draw order, **Then** visualization stacking updates correctly.

---

### User Story 6 - Perform 3D Measurements and Volume Analysis (Priority: P2)

The user measures 3D distance, area, height, volume, cut, fill, profile, cross-section, slope, bearing, and coordinates on terrain and point cloud data. Results appear in a measurement history and can be exported.

**Why this priority**: 3D quantification (earthwork volume, height clearance, profile design) is a core deliverable for planning and survey engineers.

**Independent Test**: Measure distance between two picked 3D points; compute volume within a closed polygon on DSM; verify results against reference calculations within documented tolerance.

**Acceptance Scenarios**:

1. **Given** two picked points in 3D, **When** distance is measured, **Then** horizontal, vertical, and slope distance are reported.
2. **Given** a closed area on a terrain or surface model, **When** volume is computed, **Then** cut, fill, and net volume are reported with units.
3. **Given** a profile or cross-section tool, **When** drawn on terrain or point cloud, **Then** an interactive chart and table of samples is produced.
4. **Given** multiple 3D measurements in a session, **When** the user opens measurement history, **Then** all measurements are listed with type, value, units, and timestamp.
5. **Given** a completed measurement, **When** export is requested, **Then** the user can save results in a standard report or data format.

---

### User Story 7 - Analyze Raster Imagery (Priority: P2)

An analyst applies band combinations (RGB, false color), indices (NDVI, NDWI, NDBI), raster calculator expressions, histogram, contrast/brightness/gamma, stretch, color map, and transparency on COG or raster layers.

**Why this priority**: Raster analysis transforms raw imagery into decision-ready products for agriculture, urban planning, and environmental monitoring.

**Independent Test**: Load a multispectral COG; display NDVI; adjust contrast stretch; verify pixel values at a clicked location match reference computation.

**Acceptance Scenarios**:

1. **Given** a multi-band raster, **When** RGB or false-color composite is selected, **Then** the map displays the chosen band combination.
2. **Given** required bands for NDVI, **When** the index is applied, **Then** a normalized difference visualization appears with a legend.
3. **Given** a raster calculator expression, **When** evaluated on the visible extent, **Then** results render as a derived layer or preview without freezing the UI.
4. **Given** histogram and statistics, **When** requested, **Then** min, max, mean, and distribution are shown for the selected band.
5. **Given** stretch or gamma adjustment, **When** changed, **Then** the raster display updates in near real time for the current view.

---

### User Story 8 - Use Photogrammetry Overlays (Priority: P2)

A photogrammetry technician overlays orthophotos with flight lines, camera positions, ground control points, tie points, photo centers, mission boundaries, image footprints, and camera orientation indicators for quality review.

**Why this priority**: Linking imagery acquisition geometry to the map supports QA of aerial surveys and block adjustments.

**Independent Test**: Load a sample photogrammetry project bundle; display flight lines and camera footprints; click a photo center to see orientation metadata.

**Acceptance Scenarios**:

1. **Given** photogrammetry metadata (flight lines, camera positions), **When** loaded, **Then** acquisition geometry displays over the orthophoto.
2. **Given** GCP and tie point files, **When** imported, **Then** control points appear with labels and residual info when available.
3. **Given** image footprints, **When** displayed, **Then** each frame boundary is visible and selectable.
4. **Given** a selected camera station, **When** inspected, **Then** position, orientation, and flight statistics are shown.
5. **Given** mission boundary polygon, **When** toggled, **Then** acquisition extent is clearly delineated from surrounding area.

---

### User Story 9 - Run Terrain Analysis (Priority: P3)

A planner runs visibility, viewshed, line-of-sight, watershed, drainage, flow direction, slope/aspect analysis, and contour extraction on terrain models to support site planning and hydrology review.

**Why this priority**: Terrain analysis extends DEM viewing into engineering decision support.

**Independent Test**: Place an observer point; compute viewshed; verify visible vs non-visible areas against a reference viewshed raster.

**Acceptance Scenarios**:

1. **Given** a terrain model and observer point, **When** viewshed is computed, **Then** visible and hidden areas are displayed distinctly.
2. **Given** two points, **When** line-of-sight is analyzed, **Then** the system reports clear or obstructed with obstruction location if blocked.
3. **Given** a pour point or watershed parameters, **When** watershed analysis runs, **Then** contributing area boundaries are delineated.
4. **Given** slope or aspect analysis, **When** requested for an area, **Then** results are color-coded with a legend.
5. **Given** long-running terrain analysis, **When** processing, **Then** progress is shown and the user can cancel without corrupting project state.

---

### User Story 10 - Export 3D and Raster Deliverables (Priority: P3)

The user exports GeoTIFF, PNG, JPEG, terrain profiles, cross-sections, point cloud snapshots, 3D scene images, and PDF reports. LAS/LAZ export is available through documented interfaces where full encoding is deferred.

**Why this priority**: Professionals must deliver artifacts to clients, authorities, and desktop GIS/CAD tools.

**Independent Test**: Export a terrain profile chart and a 3D scene screenshot; verify files open in standard viewers and contain expected metadata.

**Acceptance Scenarios**:

1. **Given** a visible map or 3D scene, **When** the user exports PNG or JPEG, **Then** the image matches the current viewport including legend and scale when enabled.
2. **Given** a derived raster or analysis result, **When** GeoTIFF export is requested, **Then** georeferencing and no-data are preserved.
3. **Given** a terrain profile or cross-section, **When** exported, **Then** chart and tabular data are included in the chosen format.
4. **Given** a point cloud view with active filters, **When** snapshot export runs, **Then** the image reflects current color mode and clipping.
5. **Given** a measurement or analysis report, **When** PDF export is requested, **Then** a formatted document with title, date, CRS, and results is produced.

---

### User Story 11 - Monitor Performance and Debug 3D Pipelines (Priority: P3)

A developer or power user opens developer tools to inspect GPU usage, frame rate, memory, tile load queue, point cloud octree status, raster tile cache, worker jobs, and task manager. They identify bottlenecks without leaving the application.

**Why this priority**: Hundred-million-point and multi-GB COG workloads require observability to meet performance targets in production.

**Independent Test**: Load a heavy scene; open performance dashboard; verify FPS, memory, and active worker count update in real time during navigation.

**Acceptance Scenarios**:

1. **Given** developer mode enabled, **When** the performance dashboard opens, **Then** frame rate and memory usage are displayed and update during interaction.
2. **Given** active tile or point cloud streaming, **When** the tile inspector opens, **Then** pending, loaded, and cached tile counts are visible.
3. **Given** worker-backed processing, **When** the worker monitor opens, **Then** queued and running jobs are listed with status.
4. **Given** a point cloud layer, **When** the point cloud inspector opens, **Then** point count, LOD level, and attribute availability are shown.
5. **Given** sustained interaction, **When** frame rate drops below a threshold, **Then** the system may reduce resolution or LOD automatically with optional user notification.

---

### Edge Cases

- What happens when GPU memory is exhausted during point cloud or terrain rendering? The system MUST degrade LOD, evict cache entries, and notify the user without crashing the tab.
- What happens when a COG or LiDAR URL returns partial HTTP failures? The system MUST retry with backoff, show affected tiles as unavailable, and allow continued navigation elsewhere.
- What happens when the user switches 2D ↔ 3D mid-stream while tiles are loading? In-flight requests MUST cancel or complete safely without corrupting layer state.
- What happens when CRS mismatch exists between terrain, imagery, and point cloud? The system MUST warn before display or reproject per project CRS policy from Phase 1–4.
- What happens when a LAZ file uses unsupported compression? The system MUST report a specific format error with guidance.
- What happens when the user runs analysis on an empty or clipped-away extent? The system MUST return a clear “no data in extent” message.
- What happens when local cache quota is exceeded? The system MUST evict least-recently-used entries and continue operating.
- What happens when the browser lacks required graphics capabilities? The system MUST detect capability limits and offer 2D-only or reduced-quality fallback.

## Requirements *(mandatory)*

### Functional Requirements

#### Scene & Navigation (Module 1)

- **FR-001**: System MUST support 2D, 2.5D, and 3D view modes on the same project without data loss when switching.
- **FR-002**: System MUST provide scene navigation including pan, zoom, rotate, tilt, and smooth transitions.
- **FR-003**: System MUST support perspective and orthographic camera projection.
- **FR-004**: System MUST provide compass, north indicator, camera bookmarks, and named view presets.
- **FR-005**: System MUST support configurable scene lighting and fog for depth perception in 3D.

#### Visualization Layers (Module 2)

- **FR-006**: System MUST support pluggable visualization layer types for vector features, point clouds, 3D tiles, imagery bitmaps, terrain, text, paths, polygons, scatter plots, scene graphs, and animated paths.
- **FR-007**: Each visualization layer type MUST register through the existing plugin architecture and participate in the unified layer sync lifecycle.

#### LiDAR (Module 3)

- **FR-008**: System MUST import or connect LAS, LAZ, COPC, and EPT point cloud sources.
- **FR-009**: System MUST expose point cloud metadata including classification, intensity, RGB, elevation, GPS time, return number, point source ID, user data, and scan angle when present in source data.
- **FR-010**: System MUST compute and display point cloud statistics (count, density, elevation range, classification summary).

#### Point Cloud Rendering (Module 4)

- **FR-011**: System MUST render large point clouds using level-of-detail, octree structure, streaming, frustum culling, and GPU-resident buffers.
- **FR-012**: Users MUST be able to color points by classification, elevation, intensity, RGB, and return number.
- **FR-013**: Users MUST be able to adjust point size and enable eye-dome lighting for depth perception.
- **FR-014**: System MUST support point picking, point selection, clipping box, section box, and profile line on point clouds.
- **FR-015**: System MUST target interactive navigation for point clouds of at least tens of millions of points on representative hardware, with architecture supporting hundred-million-point datasets via LOD.

#### Terrain (Module 5)

- **FR-016**: System MUST support DEM, DTM, DSM, and terrain mesh visualization.
- **FR-017**: System MUST generate or display hillshade, slope, aspect, and contours from terrain models.
- **FR-018**: Users MUST be able to query elevation, draw terrain profiles, and view terrain statistics for selected areas.
- **FR-019**: System MUST support terrain clipping and adjustable elevation offset per terrain layer.

#### COG & Raster (Modules 6–7)

- **FR-020**: System MUST open Cloud Optimized GeoTIFF sources using range requests without downloading the entire file.
- **FR-021**: System MUST read overviews, pyramids, band metadata, no-data, compression info, and support BigTIFF within documented limits.
- **FR-022**: System MUST cache raster tiles and expose histogram and per-band statistics.
- **FR-023**: Users MUST be able to apply band combinations, indices (NDVI, NDWI, NDBI), raster calculator, contrast/brightness/gamma, stretch, color maps, and transparency.

#### Photogrammetry (Module 8)

- **FR-024**: System MUST display orthophotos with flight lines, camera positions, GCPs, tie points, photo centers, mission boundaries, image footprints, camera orientation, and flight statistics when provided.

#### 3D Measurement (Module 9)

- **FR-025**: System MUST measure 3D distance, area, height, volume, cut, fill, profile, cross-section, slope, bearing, and coordinates on eligible 3D surfaces.
- **FR-026**: System MUST maintain 3D measurement history and support export of results.

#### Terrain Analysis (Module 10)

- **FR-027**: System MUST provide viewshed, line-of-sight, slope analysis, aspect analysis, hillshade, watershed, drainage, flow direction, and contour extraction on terrain models.

#### Tile, Streaming & Cache (Modules 11–12, 16)

- **FR-028**: System MUST implement a unified tile engine for vector, raster, terrain, and 3D tile requests with scheduling, priority, prefetch, and offline cache support.
- **FR-029**: System MUST stream large datasets via progressive parsing, chunk loading, background workers, and non-blocking UI.
- **FR-030**: System MUST maintain memory, persistent local disk cache, tile, raster, point cloud, and geometry caches with automatic eviction under memory pressure.

#### GPU & Performance (Modules 13, 20)

- **FR-031**: System MUST manage GPU buffers and textures through pooled resources with frustum culling, instancing, and optional dynamic resolution scaling.
- **FR-032**: System MUST run heavy processing in worker threads and report frame rate and GPU statistics in developer mode.
- **FR-033**: System MUST architecture for future graphics API upgrades without rewriting user-facing workflows.

#### 3D Layer Manager & Workspace (Modules 14–15)

- **FR-034**: System MUST provide a 3D layer manager for terrain, point cloud, raster, mesh, and 3D tile layers with visibility, opacity, LOD, clipping, lighting, color mode, and elevation offset.
- **FR-035**: System MUST provide a dedicated analysis workspace with dock panels for LiDAR, raster, terrain, profile, section, volume, and measurement tools.

#### Rust Bridge (Module 17)

- **FR-036**: System MUST define clear interfaces for future native-accelerated LiDAR processing, raster analysis, terrain analysis, mesh processing, TIN generation, contour generation, and volume calculation, integrated through the existing Rust bridge pattern.

#### Export (Module 18)

- **FR-037**: System MUST export GeoTIFF, PNG, JPEG, terrain profiles, cross-sections, point cloud snapshots, 3D scene images, and PDF reports.
- **FR-038**: System MUST expose LAS/LAZ export interfaces; full LAZ encoding MAY be deferred if documented.

#### Developer Tools (Module 19)

- **FR-039**: System MUST provide developer tools for GPU, FPS, memory, tile, point cloud, raster, terrain, worker, and task inspection when developer mode is enabled.

#### Architecture & Integration

- **FR-040**: All new capabilities MUST integrate through the existing plugin system, worker pool, command bus, event bus, and Rust bridge without replacing Phase 1–4 foundations.
- **FR-041**: System MUST NOT require a backend service for rendering or viewing; all visualization MUST run in the browser.
- **FR-042**: System MUST NOT implement BIM, IFC, digital twin, IoT, full Cesium 3D Tiles runtime, AI assistant, cloud collaboration, or multi-user editing in Phase 5; interfaces MAY be stubbed for Phase 6.

### Key Entities

- **Scene**: View mode (2D/2.5D/3D), camera state, lighting, fog, bookmarks, and active projection.
- **VisualizationLayerPlugin**: Registered layer type with sync, style, and pick behavior.
- **PointCloudDataset**: Source URI, format (LAS/LAZ/COPC/EPT), CRS, bounds, point count, attribute schema, and statistics.
- **PointCloudNode**: Octree cell with bounds, point subset, LOD level, and load state.
- **TerrainModel**: Elevation source type (DEM/DTM/DSM), resolution, vertical unit, derivatives, and mesh tiles.
- **COGSource**: URI, band metadata, pyramid levels, no-data, compression, and georeferencing.
- **RasterAnalysisRecipe**: Band mapping, index formula, stretch parameters, and derived output descriptor.
- **PhotogrammetryMission**: Flight lines, camera stations, GCPs, tie points, footprints, and mission boundary.
- **TileRequest**: Layer ID, tile key, priority, status, byte size, and cache key.
- **CacheEntry**: Resource type, key, size, last access, persistence tier (memory/disk), and eviction priority.
- **Measurement3D**: Type, geometry, value(s), units, CRS, timestamp, and linked layers.
- **TerrainAnalysisJob**: Analysis type, input extent, parameters, progress, result layer, and cancel token.
- **GpuResourceHandle**: Buffer or texture pool reference with lifecycle and usage stats.
- **ExportJob**: Output format, scope, viewport snapshot, and delivery path.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can switch between 2D and 3D view modes and regain the same layer visibility state within 3 seconds on a project with up to 20 active layers.
- **SC-002**: Users can pan and zoom across a COG larger than 10 GB without downloading more than 5% of total file size during a typical 10-minute review session.
- **SC-003**: Users can navigate a point cloud of at least 10 million points with median interactive frame rate sufficient for continuous orbit (no UI freeze longer than 1 second during initial load).
- **SC-004**: 95% of raster display, measurement, and layer toggle actions complete without blocking the main interface for more than 500 ms perceived delay.
- **SC-005**: Users can complete a terrain elevation query and profile along a 1 km line in under 10 seconds on a standard laptop without server assistance.
- **SC-006**: Users can compute a viewshed or line-of-sight analysis on a terrain model up to 2048×2048 cells and receive visual results within 30 seconds or explicit progress with cancel option.
- **SC-007**: 90% of first-time users successfully load a LAS/LAZ file and change color-by mode without documentation assistance (usability test cohort n≥10).
- **SC-008**: Exported PNG scene captures and PDF measurement reports open correctly in standard viewers with georeferencing or metadata preserved per export type.
- **SC-009**: Under memory pressure, the system recovers without tab crash in 99% of stress-test sessions involving concurrent COG, terrain, and point cloud layers.
- **SC-010**: All Phase 1–4 regression test suites continue to pass; no existing survey, import, or CAD workflow is broken by Phase 5 integration.

## Assumptions

- Phase 1 (WebGIS foundation), Phase 2 (import/layer engine), Phase 3 (geospatial processing), and Phase 4 (CAD/COGO/survey) are complete and provide plugin, worker, command, event, CRS, and project store foundations.
- Target users are professional surveyors, cadastral engineers, planners, infrastructure designers, and remote sensing analysts working on desktop or laptop browsers.
- Primary deployment is Chromium-based and Firefox browsers with hardware-accelerated graphics; Safari support is desirable but secondary for initial Phase 5 acceptance.
- Data sources are user-provided local files or HTTP/HTTPS URLs; authentication for private COG endpoints follows standard browser CORS and credential policies.
- Representative acceptance hardware is a laptop with dedicated or integrated GPU, 16 GB RAM, and stable broadband for streaming COG/EPT.
- Standard ASPRS LAS classification color conventions apply for classification color-by mode.
- Photogrammetry metadata formats align with common aerial survey exports (CSV, GeoJSON, or vendor-specific JSON); exact vendor parsers may be added incrementally.
- LAS/LAZ full write-back export may be interface-only in Phase 5 if encoding complexity defers to Phase 6; read and snapshot export are in scope.
- Full Cesium 3D Tiles runtime, BIM/IFC, digital twin, IoT, AI assistant, cloud collaboration, and multi-user editing are explicitly out of scope; only extension interfaces may be stubbed.
- Vietnamese and English UI strings follow existing i18n conventions from prior phases.
- Performance targets for hundred-million-point clouds assume LOD streaming and may require COPC/EPT for datasets exceeding local memory; monolithic LAS load limits are documented per platform.

## Out of Scope (Phase 5)

- BIM and IFC model viewing or editing
- Digital twin dashboards and live sensor (IoT) integration
- Full Cesium 3D Tiles runtime (3D Tiles interface stubs only)
- AI assistant, cloud collaboration, and multi-user concurrent editing
- Server-side rendering or mandatory backend for visualization
- Mobile-native apps (responsive web is in scope)

*Interfaces for the above MAY be defined for Phase 6 without implementation.*
