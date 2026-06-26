# Feature Specification: Geospatial Processing Engine (Phase 3)

**Feature Branch**: `003-geospatial-processing-engine`  
**Created**: 2026-06-26  
**Status**: Draft  
**Input**: User description: "Phase 3 — transform GeoLibre from a GIS viewer into a browser-based geospatial processing platform. Integrate in-browser analytical database for large tabular/spatial datasets, SQL-backed attribute exploration, Vietnamese national coordinate system (VN-2000) support with batch transformation, geometry operations, spatial indexing, CRS detection, Shapefile import, data validation, export engine, background processing with cancel/retry/resume, performance safeguards, standardized processing APIs, developer diagnostics, and Rust/WASM-ready interfaces. All heavy work in background workers; no backend processing. Excludes DXF/DWG parsers, LiDAR, COG/GeoTIFF, deck.gl point cloud, BIM, and 3D terrain (interface stubs only for Phase 4)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Explore Large Attribute Datasets with SQL-Backed Pagination (Priority: P1)

A Vietnamese surveying engineer opens the attribute table for a layer containing hundreds of thousands or millions of records imported from CSV, Excel, or GeoJSON. They search, filter, sort, show or hide columns, freeze key columns, and page through results without the application loading the entire dataset into the main interface memory. Results feel instantaneous because only the visible window of rows is fetched using declarative queries (e.g., filter by elevation, order by point ID, limit page size).

**Why this priority**: Phase 2 attribute tables work for moderate datasets but cannot scale to office-scale inventories. SQL-backed exploration is the foundation for every downstream analytics and QA workflow.

**Independent Test**: Import a sample dataset with at least 100,000 rows; open attribute table, apply a filter (`elevation > 100`), sort, paginate, toggle column visibility, and export the filtered result — all while the map workspace remains interactive.

**Acceptance Scenarios**:

1. **Given** a layer registered in the analytical store, **When** the user opens the attribute table, **Then** the first page of rows loads within acceptable time without freezing the UI.
2. **Given** the attribute table is open, **When** the user applies search, filter, or sort, **Then** only matching rows are shown and the query is executed in the background without blocking map interaction.
3. **Given** a wide table, **When** the user hides non-essential columns or freezes identifier columns, **Then** the layout preference persists for the session and scrolling remains smooth.
4. **Given** a filtered result set, **When** the user exports results, **Then** the export contains only the filtered rows in the chosen format.
5. **Given** a dataset too large to hold fully in application memory, **When** browsing attributes, **Then** the system never loads the entire dataset into the primary UI thread memory at once.

---

### User Story 2 - Transform Coordinates with VN-2000 and Standard Projections (Priority: P1)

The engineer selects a point layer or coordinate list and converts between WGS 84, VN-2000 (per-province zones with 3° and 6° central meridians), UTM, and Web Mercator. They choose source and target coordinate reference systems, run batch conversion on 100 to 1,000,000 points, monitor progress, cancel or resume interrupted jobs, and review a summary (success count, skipped count, error details).

**Why this priority**: VN-2000 is mandatory for legal surveying deliverables in Vietnam. Batch transformation is a daily task for cadastral and topographic engineers.

**Independent Test**: Load sample points in WGS 84; batch-transform to a selected VN-2000 zone (e.g., Hanoi 3° zone); verify transformed coordinates fall within expected national ranges and summary report matches input count.

**Acceptance Scenarios**:

1. **Given** a point dataset in a known CRS, **When** the user selects target VN-2000 zone for a specific province, **Then** transformed coordinates are produced with documented false easting, false northing, scale factor, ellipsoid, and datum metadata.
2. **Given** a batch of 10,000 points, **When** conversion runs, **Then** progress is shown, the UI remains usable, and the user can cancel mid-run.
3. **Given** a cancelled conversion, **When** the user chooses resume, **Then** processing continues from the last checkpoint without reprocessing completed points.
4. **Given** invalid or out-of-range input coordinates, **When** batch conversion completes, **Then** failures are listed in a result summary without aborting the entire job.
5. **Given** the national projection library, **When** authorities publish updated parameters, **Then** new zone definitions can be added without rewriting user-facing workflows.

---

### User Story 3 - Detect or Assign Coordinate Reference Systems (Priority: P1)

When data is imported or opened, the system attempts to detect EPSG codes, projection names, and plausible coordinate ranges. If detection is uncertain, a guided wizard asks the user to confirm or select the correct CRS before data is displayed or transformed.

**Why this priority**: Misassigned CRS is the leading cause of misplaced survey data. Automatic detection plus a clear fallback wizard prevents silent errors.

**Independent Test**: Import files with embedded CRS, with sidecar projection files, and with no CRS metadata; verify auto-detection where possible and wizard prompt where not.

**Acceptance Scenarios**:

1. **Given** a file with embedded CRS metadata, **When** import completes, **Then** the detected CRS is shown and applied unless the user overrides it.
2. **Given** coordinates whose numeric range suggests a known national grid, **When** detection runs, **Then** the system proposes the most likely CRS with confidence indication.
3. **Given** ambiguous or missing CRS, **When** the user opens the layer, **Then** a CRS assignment wizard blocks silent display until the user confirms or selects a system.
4. **Given** a user-assigned CRS, **When** saved to the project, **Then** the assignment persists across sessions.

---

### User Story 4 - Import ESRI Shapefile Packages (Priority: P2)

The engineer imports Shapefile datasets delivered as `.shp` with companion `.shx` and `.dbf`, optionally `.prj` and zipped archives. The system creates a map layer automatically. If `.prj` is missing, the CRS wizard from User Story 3 is invoked before features are shown.

**Why this priority**: Shapefile remains the most common exchange format from government agencies and legacy CAD/GIS workflows in Vietnam.

**Independent Test**: Import zipped and unzipped sample shapefiles with and without `.prj`; verify layer creation, attribute preservation, and CRS handling.

**Acceptance Scenarios**:

1. **Given** a valid shapefile set (SHP + SHX + DBF), **When** the user imports it, **Then** geometry and attributes appear as a new vector layer.
2. **Given** a ZIP archive containing a complete shapefile set, **When** imported, **Then** extraction and import succeed in one flow.
3. **Given** a shapefile without `.prj`, **When** import reaches CRS step, **Then** the user must assign CRS via the wizard before the layer is displayed.
4. **Given** a corrupt or incomplete shapefile, **When** import fails, **Then** a specific error message identifies the missing or invalid component.

---

### User Story 5 - Run Geometry Measurements and Operations (Priority: P2)

The engineer measures distance, area, bearing, and azimuth; finds intersections, buffers, unions, differences, centroids, envelopes, convex hulls, and nearest points on vector layers. Results appear on the map and in a results panel suitable for surveying notes.

**Why this priority**: Field verification and office checking require standard geodesy and planimetric operations without exporting to desktop GIS.

**Independent Test**: On a sample polygon and line layer, run buffer, area, distance, and nearest-point operations; verify numeric results and map graphics match reference values on test data.

**Acceptance Scenarios**:

1. **Given** selected features or drawn inputs, **When** the user runs a supported geometry operation, **Then** results render on the map and numeric values are shown with units.
2. **Given** a multi-feature selection, **When** union or difference is requested, **Then** the output feature is added as a temporary result layer or overlay.
3. **Given** a large input geometry, **When** an operation runs, **Then** processing occurs in the background without blocking pan/zoom.
4. **Given** invalid input geometry, **When** an operation is attempted, **Then** the user receives a clear validation message instead of a silent failure.

---

### User Story 6 - Spatial Search and Map Hit Testing (Priority: P2)

The engineer queries features by map viewport, bounding box, nearest-neighbor search, and click hit-testing on dense point layers. Spatial index acceleration keeps interactions responsive on large datasets.

**Why this priority**: Selecting and inspecting features in dense cadastral or utility point clouds requires sub-second spatial queries.

**Independent Test**: Load 50,000+ points; verify viewport query, nearest search, and click selection respond within target latency.

**Acceptance Scenarios**:

1. **Given** a dense point layer, **When** the user clicks the map, **Then** the nearest feature within tolerance is identified quickly.
2. **Given** a panned/zoomed map view, **When** the viewport changes, **Then** only features in view are considered for rendering and list queries where applicable.
3. **Given** a drawn bounding box, **When** the user runs a spatial search, **Then** all intersecting features are listed and selectable.
4. **Given** a spatial index rebuild after data change, **When** complete, **Then** subsequent queries reflect the updated geometry set.

---

### User Story 7 - Validate Data Quality Before Delivery (Priority: P2)

Before export or submission, the engineer runs a validation pass that checks invalid geometry, duplicate points, missing coordinates, null geometry, self-intersections, missing projection, and text encoding issues. A structured error report lists each issue with location, severity, and suggested remediation.

**Why this priority**: Survey deliverables are rejected on geometry and metadata defects. In-browser validation reduces rework.

**Independent Test**: Run validation on sample datasets containing known defects; verify each defect type is reported with row/feature reference.

**Acceptance Scenarios**:

1. **Given** a vector layer, **When** the user runs validation, **Then** a report categorizes issues by type and severity.
2. **Given** invalid geometries, **When** listed in the report, **Then** each entry links to map location and attribute row where possible.
3. **Given** a clean dataset, **When** validation completes, **Then** the report states no issues found.
4. **Given** validation is running on a large layer, **When** in progress, **Then** the user can cancel and partial results are discarded cleanly.

---

### User Story 8 - Export Processed Data via Guided Wizard (Priority: P2)

The engineer exports layers or query results to GeoJSON, CSV, Excel, KML, and GPX through an export wizard that confirms CRS, attribute selection, and extent. Shapefile, DXF, and DWG appear as selectable formats only when supported; otherwise they are marked as forthcoming with interface stubs.

**Why this priority**: Processing is incomplete without trustworthy export back to partner systems and authorities.

**Independent Test**: Export a filtered attribute result and a full layer to GeoJSON and CSV; re-import in Phase 2 flow and verify round-trip fidelity.

**Acceptance Scenarios**:

1. **Given** a layer or filtered query result, **When** the user opens the export wizard, **Then** they can choose format, scope (full layer vs. current filter/selection), and output CRS.
2. **Given** GeoJSON, CSV, Excel, KML, or GPX export, **When** confirmed, **Then** a downloadable file is produced with progress feedback.
3. **Given** Shapefile export is not yet implemented, **When** shown in the wizard, **Then** it is disabled or marked "coming soon" without breaking the wizard.
4. **Given** a large export, **When** processing runs, **Then** the user can cancel and no corrupt partial file is offered as complete.

---

### User Story 9 - Manage Background Processing Tasks (Priority: P3)

Long-running jobs (batch coordinate conversion, validation, export, spatial operations) appear in a unified task queue with status, progress, priority, cancel, retry, and resume. Multiple jobs can run concurrently up to a configurable worker pool limit without degrading UI responsiveness.

**Why this priority**: Phase 2 introduced basic import task tracking; Phase 3 adds processing workloads that require richer job control.

**Independent Test**: Start three long jobs; cancel one, retry one failed job, resume one interrupted job; verify queue state and outcomes.

**Acceptance Scenarios**:

1. **Given** a running processing job, **When** displayed in the task queue, **Then** it shows name, type, percent complete, and elapsed time.
2. **Given** a failed job, **When** the user retries, **Then** the job restarts with the same parameters.
3. **Given** a cancelled batch conversion with checkpoint support, **When** resumed, **Then** previously completed records are skipped.
4. **Given** multiple jobs queued, **When** worker pool is at capacity, **Then** additional jobs wait fairly by priority without freezing the UI.

---

### User Story 10 - Use Developer Diagnostics for Field Debugging (Priority: P3)

A power user or developer opens diagnostic panels to inspect worker health, projection definitions, analytical query history, memory usage, and performance metrics. These tools support troubleshooting in the field without external browser devtools expertise.

**Why this priority**: Browser-based GIS is harder to debug than desktop tools; first-class diagnostics reduce support burden during pilot deployments.

**Independent Test**: Open each diagnostic panel during an active batch job; verify live metrics update and no production user workflow is blocked.

**Acceptance Scenarios**:

1. **Given** background workers are active, **When** the worker monitor is opened, **Then** running jobs, queue depth, and recent errors are visible.
2. **Given** a coordinate transformation, **When** the projection viewer is opened, **Then** source and target definition parameters are readable.
3. **Given** executed analytical queries, **When** query history is opened, **Then** recent statements and durations are listed.
4. **Given** diagnostic mode, **When** enabled, **Then** it does not alter normal user data or project state.

---

### Edge Cases

- What happens when analytical database initialization fails (low memory, unsupported browser)?
- How does the system behave when a batch conversion is interrupted by tab close or browser crash — can resume use local checkpoint storage?
- What happens when shapefile DBF encoding is legacy Vietnamese Windows codepage?
- How are mixed geometry types handled in spatial index queries?
- What happens when the user assigns wrong CRS and later runs validation — does the report flag implausible coordinates?
- How does export behave when filtered query returns zero rows?
- What happens when two concurrent jobs modify the same layer — last-write-wins or conflict warning?
- How does the wizard behave for coordinates that fit multiple VN-2000 zones equally well?

## Requirements *(mandatory)*

### Functional Requirements

#### Analytical Data Store (Module 1)

- **FR-001**: System MUST open CSV, Excel, and GeoJSON datasets in an in-browser analytical store capable of SQL queries without loading entire datasets into primary UI memory.
- **FR-002**: System MUST execute filter, sort, limit, and aggregate queries against registered tables in background workers.
- **FR-003**: System MUST maintain query history and result caching for repeated attribute exploration within a session.
- **FR-004**: System MUST expose a table provider abstraction so UI components request pages of data declaratively rather than holding full datasets.

#### Attribute Table (Module 2)

- **FR-005**: Attribute table MUST source rows from the analytical store using server-style pagination executed client-side.
- **FR-006**: Users MUST be able to search, filter, sort, toggle column visibility, and freeze columns in the attribute table.
- **FR-007**: Attribute table MUST use virtual scrolling so only visible rows are rendered.
- **FR-008**: Users MUST be able to export the current filtered attribute result from the table.

#### Coordinate Engine (Modules 3–5)

- **FR-009**: System MUST provide a coordinate engine supporting WGS 84, VN-2000 (all provincial zones with 3° and 6° central meridians), UTM, and Web Mercator.
- **FR-010**: System MUST maintain a projection registry with definitions including central meridian, false easting, false northing, scale factor, ellipsoid, and datum.
- **FR-011**: System MUST ship a Vietnamese national projection library covering 63 provinces, extensible when official parameters change.
- **FR-012**: System MUST support single-point and batch coordinate transformation from 100 up to 1,000,000 points per job.
- **FR-013**: Batch transformation jobs MUST report progress, support cancel, and support resume from last checkpoint where applicable.
- **FR-014**: Batch jobs MUST produce a result summary with success, skipped, and failed counts plus per-failure reasons.
- **FR-015**: System MUST prepare interfaces for high-precision grid-shift transformations without requiring them for initial release.

#### PROJ-Compatible Transformation Interface (Module 4)

- **FR-016**: System MUST expose a projection provider interface supporting transform, batch transform, register projection, load definition, and load grid shift — independent of any single JavaScript library implementation.
- **FR-017**: Initial implementation MAY use a JavaScript fallback for small batches; large batches MUST run in background workers.

#### Geometry Engine (Module 7)

- **FR-018**: System MUST provide distance, area, bearing, azimuth, intersection, buffer, union, difference, centroid, envelope, convex hull, and nearest-point operations on vector data.
- **FR-019**: Geometry operations MUST run in background workers for non-trivial inputs.
- **FR-020**: Geometry engine MUST expose a stable interface so implementations can be replaced without UI changes.

#### Spatial Index (Module 8)

- **FR-021**: System MUST maintain a spatial index per eligible vector layer supporting bounding-box query, viewport query, nearest-neighbor search, and map hit testing.
- **FR-022**: Spatial index MUST rebuild incrementally or on demand when underlying features change.

#### CRS Detection (Module 9)

- **FR-023**: System MUST attempt automatic CRS detection from embedded metadata, sidecar projection files, and coordinate value ranges.
- **FR-024**: When CRS cannot be determined confidently, system MUST present a CRS assignment wizard before displaying or transforming data.
- **FR-025**: User-assigned CRS MUST persist in project state.

#### Shapefile Import (Module 10)

- **FR-026**: System MUST import ESRI Shapefile datasets (SHP, SHX, DBF) and ZIP archives containing them.
- **FR-027**: System MUST read `.prj` when present and map to internal projection definitions.
- **FR-028**: When `.prj` is absent, system MUST invoke CRS wizard before layer display.

#### Data Validation (Module 11)

- **FR-029**: System MUST validate invalid geometry, duplicate points, missing coordinates, null geometry, self-intersection, missing projection, and encoding issues.
- **FR-030**: Validation MUST produce a structured report linkable to features and attribute rows.

#### Export Engine (Module 12)

- **FR-031**: System MUST export to GeoJSON, CSV, Excel, KML, and GPX via a guided export wizard.
- **FR-032**: System MUST define interfaces for Shapefile, DXF, and DWG export without implementing DXF/DWG parsers in Phase 3.
- **FR-033**: Export wizard MUST confirm format, scope, CRS, and attribute inclusion before execution.

#### Processing Tasks (Module 13)

- **FR-034**: System MUST extend the task queue to cover processing jobs with cancel, retry, resume, and priority.
- **FR-035**: System MUST use a worker pool with configurable concurrency limits.

#### Performance (Module 14)

- **FR-036**: System MUST use chunk processing, streaming, caching, and object reuse so UI thread never blocks on heavy computation.
- **FR-037**: System MUST target datasets up to one million points/rows for batch operations with documented memory safeguards.
- **FR-038**: Progressive rendering MUST apply when displaying results of large operations.

#### Rust / WASM Bridge (Module 15)

- **FR-039**: System MUST define bridge interfaces for coordinate, geometry, projection, topology, and COGO engines swappable without UI rewrites.
- **FR-040**: Phase 3 MUST ship working JavaScript/worker implementations behind these interfaces; WASM modules MAY be added incrementally.

#### Unified Processing API (Module 16)

- **FR-041**: System MUST expose consistent service APIs for coordinate transform, geometry operations, analytical query, projection load, import open, and export save across modules.
- **FR-042**: Plugins MUST be able to register additional projections, validators, and exporters through existing extension points.

#### Developer Tools (Module 17)

- **FR-043**: System MUST provide diagnostic views for worker monitor, projection viewer, analytical console, performance monitor, memory usage, and task manager accessible without breaking normal workflows.

#### Architecture & Compatibility

- **FR-044**: Phase 3 MUST extend Phase 1 and Phase 2 architecture without replacing project store, command bus, event bus, plugin registry, or layer sync patterns.
- **FR-045**: All heavy parsing, transformation, validation, and export MUST run in Web Workers — never on the primary UI thread.
- **FR-046**: System MUST NOT require backend upload or server-side processing for Phase 3 capabilities.
- **FR-047**: System MUST NOT implement in Phase 3: DXF parser, DWG parser, LibreDWG integration, LiDAR (LAS/LAZ), COG/GeoTIFF raster analytics, deck.gl point cloud, BIM, or 3D terrain (interface stubs only).

### Key Entities

- **Analytical Database Session**: In-browser database instance bound to a project or layer; holds registered tables, query cache, and connection lifecycle.
- **Table Registration**: Mapping between a layer or imported file and a queryable table name with schema metadata (columns, types, row count estimate).
- **Query Job**: Background execution of an analytical SQL statement with status, duration, row count, and error message.
- **Projection Definition**: Identifiable CRS entry with EPSG code (if any), human label, parameter set (central meridian, false easting/northing, scale, ellipsoid, datum), and optional grid-shift reference.
- **VN-2000 Zone**: Province-linked projection entry supporting 3° and 6° zone variants per national surveying standards.
- **Transformation Job**: Batch coordinate conversion job with source CRS, target CRS, input feature set, checkpoint cursor, progress, and result summary.
- **Geometry Operation Job**: Single or multi-input geometry computation with operation type, parameters (e.g., buffer distance), and result geometry.
- **Spatial Index**: Per-layer accelerated structure for bounding-box and nearest queries with version tied to feature revision.
- **CRS Detection Result**: Confidence-scored proposal with detected EPSG, inferred range, and whether user confirmation is required.
- **Validation Finding**: Typed issue (geometry, attribute, CRS, encoding) with severity, feature/row reference, and message.
- **Export Job**: Wizard-confirmed export with format, scope, CRS, and output file reference.
- **Processing Task**: Generalized queue item extending Phase 2 worker jobs with priority, retry count, resume token, and worker pool assignment.
- **Engine Bridge Contract**: Interface boundary describing coordinate, geometry, and projection operations for JavaScript or WASM backends.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can filter and page through at least 100,000 attribute rows with perceived instant feedback (under 1 second for typical filter/sort/page operations on a standard surveying workstation).
- **SC-002**: Users can batch-transform 100,000 points between WGS 84 and a selected VN-2000 zone without browser tab freeze, with progress updates at least every 2 seconds.
- **SC-003**: 95% of sample shapefiles with complete SHP/SHX/DBF import successfully on first attempt; missing PRJ always triggers CRS wizard rather than silent misplacement.
- **SC-004**: CRS wizard resolves 100% of intentionally ambiguous test files — no layer is displayed at wrong location without user confirmation.
- **SC-005**: Spatial click selection on a 50,000-point layer returns a feature within 500 ms on a standard surveying workstation.
- **SC-006**: Validation report identifies 100% of planted defects in the Phase 3 sample defect suite (invalid geometry, duplicates, missing coords, self-intersection, missing CRS).
- **SC-007**: GeoJSON → process → export → re-import round trip preserves feature count and attribute keys for sample layers.
- **SC-008**: Cancelling a long-running job stops background work within 5 seconds and leaves project state consistent (no orphan partial layers).
- **SC-009**: Resuming an interrupted batch conversion skips already-processed records and completes remaining records with accurate final summary counts.
- **SC-010**: With three concurrent background jobs, map pan/zoom remains interactive (no UI freeze exceeding 100 ms during interaction).
- **SC-011**: Vietnamese surveying engineers completing a pilot checklist rate coordinate transformation and attribute exploration workflows as usable without desktop GIS for defined tasks (target: 80% positive on structured pilot survey).
- **SC-012**: Developer diagnostics panels display live worker and memory metrics during active jobs without requiring external browser developer tools.

## Assumptions

- Phase 1 (`001-webgis-foundation`) and Phase 2 (`002-data-import-layer`) are complete: workspace shell, map canvas, layer engine, import pipeline, attribute table shell, worker manager, plugin registry, command/event buses, and notifications exist and will be extended—not replaced.
- Primary users are Vietnamese surveying and cadastral engineers on desktop browsers (≥1280×720) with 8 GB+ RAM recommended for million-row workloads.
- All processing remains fully client-side; no backend service is introduced in Phase 3.
- VN-2000 library initial content covers 63 provinces with both 3° and 6° zone definitions based on published national parameters; updates are data-driven configuration changes.
- Grid-shift files (NTv2 or equivalent) are optional in Phase 3; high-precision survey-grade transforms may be refined in Phase 4 with WASM PROJ.
- Geometry operations initially use a JavaScript geospatial library behind the geometry engine interface; accuracy is suitable for office QA, not replacing certified geodesy software for legal submissions unless stated otherwise.
- Shapefile support targets common ESRI vector shape types and DBF field types; exotic topologies and multi-patch are best-effort.
- DXF, DWG, LiDAR, COG/GeoTIFF analytics, point cloud visualization, BIM, and 3D terrain remain Phase 4+ with interface stubs only in Phase 3.
- Resume/checkpoint for batch jobs uses browser-local persistent storage where available; private browsing modes may not support resume.
- ANSI/legacy encoding for DBF and CSV follows Windows-1252/Vietnamese codepage conventions established in Phase 2.
- Sample datasets including large CSV/GeoJSON, shapefiles, and VN-2000 test points are added to `sample-data/` for QA and automated tests.
- Rust/WASM modules are prepared incrementally; Phase 3 success does not require every engine to be WASM-backed on day one.

## Dependencies

- Phase 1: application shell, map workspace, project persistence, command bus, event bus, worker infrastructure, plugin API, notifications.
- Phase 2: import engine, layer builder, feature store, attribute table UI shell, layer sync, selection sync, task queue for imports.
- Browser support: modern Chromium-based and Firefox browsers with Web Worker, IndexedDB (for checkpoints), and WASM capabilities.

## Out of Scope (Phase 3)

- DXF and DWG parsing or export implementation (interface only)
- LibreDWG or proprietary CAD runtime integration
- LiDAR (LAS/LAZ) import, visualization, or analysis
- Cloud Optimized GeoTIFF (COG) and GeoTIFF raster processing
- deck.gl point cloud and 3D point cloud rendering
- BIM models and 3D terrain analysis
- Server-side processing, cloud upload pipelines, or multi-user real-time collaboration
- Certified legal submission signing — Phase 3 assists preparation, not statutory certification
- Full COGO survey computation suite (interface prepared for Phase 4)
- Replacing Phase 2 import formats already delivered (GeoJSON, CSV, Excel, KML, GPX, TopoJSON) — Phase 3 extends rather than rewrites them
