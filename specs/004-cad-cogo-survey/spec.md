# Feature Specification: CAD, COGO & Survey Professional Suite (Phase 4)

**Feature Branch**: `004-cad-cogo-survey`  
**Created**: 2026-06-26  
**Status**: Draft  
**Input**: User description: "Phase 4 — Extend GeoLibre on the Phase 3 codebase into a professional browser-based surveying suite for Vietnamese cadastral engineers. Deliver production-ready DXF import/export, DWG adapter architecture (interfaces only), COGO engine, survey measurement tools, parcel editor, topology engine, snapping, CAD map editing, label engine, symbol library, project templates, CAD layer manager, print layout, survey reports, Rust/WASM-ready engine bridges, performance safeguards, and QA sample datasets. Prepare interfaces only (no full implementation) for LiDAR, LAS/LAZ, COPC, COG/GeoTIFF streaming, terrain, mesh, and BIM for Phase 5. All new capabilities must integrate with existing plugin system, worker pool, and command/event architecture without replacing Phase 1–3 foundations."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Import CAD Drawings as Survey Layers (Priority: P1)

A cadastral engineer receives a DXF drawing from a contractor or legacy AutoCAD workflow. They import the file into GeoLibre Survey; points, lines, polylines, arcs, circles, text, blocks, hatches, and dimensions appear as map layers with CAD layer names, colors, linetypes, scale, and rotation preserved. The drawing displays correctly in VN-2000 coordinates and aligns with the basemap.

**Why this priority**: DXF is the primary CAD exchange format in Vietnam. Without reliable import, engineers cannot replace the AutoCAD → QGIS handoff in daily work.

**Independent Test**: Import sample DXF files (R12, 2000, 2004, 2007) containing mixed entities; verify layer list, symbology, and coordinate alignment against known control points.

**Acceptance Scenarios**:

1. **Given** a valid DXF with POINT, LINE, LWPOLYLINE, POLYLINE, CIRCLE, ARC, TEXT, MTEXT, INSERT, BLOCK, HATCH, and DIMENSION entities, **When** the user imports it, **Then** equivalent map features are created with geometry and attributes intact.
2. **Given** a DXF with named CAD layers, **When** import completes, **Then** each CAD layer maps to a distinct layer group with original name, color, linetype, lineweight, and visibility state.
3. **Given** a DXF in metric units with VN-2000 coordinates, **When** displayed on the map, **Then** features align within survey tolerance to reference control points.
4. **Given** a DXF with block inserts (scale, rotation, nested blocks), **When** imported, **Then** block geometry is expanded or referenced consistently and placement matches the source drawing.
5. **Given** an unsupported or corrupt DXF, **When** import fails, **Then** the user receives a specific error identifying the version or entity problem.

---

### User Story 2 - Export Survey Deliverables to DXF (Priority: P1)

The engineer exports selected layers or filtered features to DXF for delivery to authorities, contractors, or AutoCAD users. Exported files open directly in AutoCAD with correct layers, colors, linetypes, lineweights, text, blocks, metric units, VN-2000 coordinates, and correct zoom extents.

**Why this priority**: Legal and contractual deliverables in Vietnam still require CAD-compatible files. Round-trip fidelity is the proof of professional readiness.

**Independent Test**: Export a VN-2000 point/line/polygon layer to DXF; open in AutoCAD (or compatible viewer); verify layer symbology, units, extents, and coordinate values against source data.

**Acceptance Scenarios**:

1. **Given** vector layers with survey geometry and attributes, **When** the user exports to DXF, **Then** POINT, LINE, POLYLINE, TEXT, and BLOCK entities are written with layer and style metadata preserved.
2. **Given** export in VN-2000, **When** opened in AutoCAD, **Then** coordinates are in meters and match source values within documented tolerance.
3. **Given** a mixed-layer export, **When** AutoCAD opens the file, **Then** zoom extents frame all exported geometry without manual zoom.
4. **Given** text labels and block references, **When** exported, **Then** scale, rotation, and insertion points match the map representation.
5. **Given** export of a filtered subset, **When** completed, **Then** only selected scope features appear in the output file.

---

### User Story 3 - Perform COGO Calculations in the Field (Priority: P1)

A surveyor performs coordinate geometry calculations—bearing, azimuth, traverse, resection, intersections, forward/inverse computations, deflection, curves (circular and spiral), offsets, stations, and chainage—through a unified calculation workspace. Results can be applied to new points, traverse legs, or exported to reports.

**Why this priority**: COGO is the daily mathematics of land surveying. A professional suite must replace spreadsheet and handheld calculator workflows.

**Independent Test**: Run a closed traverse and a resection against known sample coordinates; verify computed coordinates match published test vectors within millimeter-to-centimeter tolerance at typical VN-2000 grid distances.

**Acceptance Scenarios**:

1. **Given** two known points, **When** the user runs forward/inverse calculation, **Then** distance, bearing, and azimuth match reference values.
2. **Given** a traverse with measured angles and distances, **When** computed, **Then** closure error and adjusted coordinates are reported.
3. **Given** three known control points and observed angles/distances, **When** resection is run, **Then** the computed station coordinates match reference solution.
4. **Given** curve parameters (radius, delta, spiral length), **When** curve stakeout is calculated, **Then** station coordinates along the curve are produced at requested intervals.
5. **Given** any COGO operation, **When** inputs are invalid (negative distance, impossible intersection), **Then** the system reports a clear validation error without silent wrong results.

---

### User Story 4 - Measure and Document Survey Quantities on the Map (Priority: P1)

The engineer uses interactive survey tools to measure distance, area, perimeter, bearing, azimuth, slope, elevation (where data exists), coordinates, profiles, and cross-sections. Measurements are stored in a session history for review and inclusion in reports.

**Why this priority**: Measurement is the most frequent map interaction after navigation. Professional users expect CAD-grade precision and auditability.

**Independent Test**: Measure distance and area on a known sample parcel; compare results to certified area report; verify measurement history records all operations.

**Acceptance Scenarios**:

1. **Given** two points on the map, **When** distance is measured, **Then** ground distance and grid distance are shown with units.
2. **Given** a closed polygon, **When** area is measured, **Then** area and perimeter match reference values within tolerance.
3. **Given** a polyline path, **When** profile or cross-section is requested, **Then** a chart or table of station vs elevation is produced when elevation data is available.
4. **Given** multiple measurements in a session, **When** the user opens measurement history, **Then** all prior measurements are listed with timestamp, type, and values.
5. **Given** measurements in VN-2000, **When** coordinates are displayed, **Then** they use the project CRS formatting conventions.

---

### User Story 5 - Edit Cadastral Parcels with Topology Safety (Priority: P2)

A cadastral technician splits, merges, adjusts boundaries, and edits parcel vertices (move, add, delete) with snapping and topology validation. Operations support undo/redo and flag topology errors (gaps, overlaps, self-intersections) before save.

**Why this priority**: Parcel boundary editing is core cadastre work and requires more than simple geometry draw tools.

**Independent Test**: Split a sample parcel into two; merge back; verify area conservation and topology check passes; undo each step successfully.

**Acceptance Scenarios**:

1. **Given** a selected parcel polygon, **When** the user splits along a line, **Then** two valid polygons are created with areas summing to the original within tolerance.
2. **Given** adjacent parcels, **When** merged, **Then** a single polygon results and shared boundary is dissolved.
3. **Given** vertex edit mode, **When** a vertex is moved with snap enabled, **Then** the vertex snaps to eligible targets and topology is revalidated.
4. **Given** an edit causing overlap or gap, **When** topology check runs, **Then** the issue is reported with feature identification before commit.
5. **Given** a series of edits, **When** the user undoes and redoes, **Then** map and attribute state match expected intermediate steps.

---

### User Story 6 - Run Topology Operations on Vector Data (Priority: P2)

The engineer performs union, difference, buffer, intersection, polygon split, polygon merge, validation, and repair on parcel or planning layers. Results feed back into layers or export workflows.

**Why this priority**: Cadastral and planning workflows require reliable polygon operations beyond basic draw/edit.

**Independent Test**: Union two adjacent parcels; buffer a road centerline; validate and repair a self-intersecting polygon from sample data.

**Acceptance Scenarios**:

1. **Given** two overlapping polygons, **When** union is run, **Then** a single valid polygon results.
2. **Given** a polygon and a cutting line, **When** split is run, **Then** resulting pieces are valid and collectively cover the original area.
3. **Given** invalid geometry (self-intersection, ring orientation), **When** validation runs, **Then** issues are listed and repair may be offered where safe.
4. **Given** large inputs, **When** topology operation runs, **Then** progress is shown and the UI remains responsive.
5. **Given** topology output, **When** applied to a layer, **Then** the result participates in snapping and parcel editing workflows.

---

### User Story 7 - Draft with CAD-Grade Snapping and Editing (Priority: P2)

The engineer creates, modifies, copies, pastes, rotates, scales, moves, mirrors, offsets, trims, extends, fillets, chamfers, explodes, and joins features on the map with AutoCAD-style snapping (vertex, edge, midpoint, endpoint, intersection, grid, angle, distance) and dynamic alignment guides.

**Why this priority**: Professional drafting speed depends on snapping and familiar editing commands.

**Independent Test**: Draw a parcel boundary using endpoint and intersection snap; trim two crossing lines; verify geometry matches expected CAD outcome on sample exercise.

**Acceptance Scenarios**:

1. **Given** snap modes enabled, **When** the cursor nears a vertex, edge, or intersection, **Then** snap indicator and acquisition behave predictably.
2. **Given** selected features, **When** move/rotate/scale/mirror with base point, **Then** geometry transforms preserve topology unless operation inherently changes it.
3. **Given** two crossing lines, **When** trim or extend is applied, **Then** result matches chosen boundary edge.
4. **Given** fillet or chamfer on two lines, **When** applied with radius/distance, **Then** arc or chamfer segment is created at the corner.
5. **Given** a block or grouped geometry, **When** explode is run, **Then** constitutive features become individually editable.

---

### User Story 8 - Manage CAD Layers Like a Drawing Package (Priority: P2)

The engineer manages layer freeze, lock, color, filter, group, state, visibility, lineweight, linetype, and transparency for CAD-imported and user-created layers from a dedicated layer manager panel.

**Why this priority**: CAD workflows are layer-centric; GIS layer tree alone is insufficient for drafting-oriented users.

**Independent Test**: Import DXF with 20+ layers; freeze, lock, and recolor layers; save layer state; restore and verify map rendering.

**Acceptance Scenarios**:

1. **Given** multiple CAD layers, **When** a layer is frozen, **Then** it is hidden and cannot be edited until thawed.
2. **Given** a locked layer, **When** the user attempts edit, **Then** the operation is blocked with explanation.
3. **Given** layer filters (by name pattern or group), **When** applied, **Then** only matching layers appear in the manager and on map per visibility rules.
4. **Given** a saved layer state, **When** restored, **Then** visibility, color, linetype, and lock/freeze settings match the saved snapshot.
5. **Given** layer style changes, **When** applied, **Then** map symbology updates without reimporting source CAD file.

---

### User Story 9 - Produce Print Layouts and Formal Maps (Priority: P3)

The engineer composes a print layout with map frame, north arrow, scale bar, legend, coordinate grid, and title block; exports to PDF at standard sheet sizes (A4, A3, A2, A1, A0) or custom dimensions.

**Why this priority**: Formal map products are required for submissions, even when primary analysis is digital.

**Independent Test**: Create layout on sample project; export A3 PDF; verify scale bar, north arrow, legend, and grid labels are legible and georeferenced.

**Acceptance Scenarios**:

1. **Given** a map view, **When** the user adds a layout frame, **Then** scale and extent are shown and adjustable.
2. **Given** layout elements (north arrow, scale bar, legend, grid, title block), **When** placed, **Then** they update when map scale or CRS display settings change.
3. **Given** a completed layout, **When** exported to PDF at A3, **Then** output prints at correct scale within documented tolerance.
4. **Given** custom page size, **When** exported, **Then** margins and element positions are preserved.
5. **Given** VN-2000 project, **When** coordinate grid is shown, **Then** grid labels use project CRS conventions.

---

### User Story 10 - Generate Survey Reports for Delivery (Priority: P3)

The engineer generates coordinate tables, bearing tables, area reports, traverse reports, parcel reports, and consolidated survey reports; exports to PDF, Excel, and CSV.

**Why this priority**: Reports accompany every field survey and cadastral submission.

**Independent Test**: Run traverse COGO on sample data; generate traverse report; compare coordinates and bearings to reference report.

**Acceptance Scenarios**:

1. **Given** a point layer, **When** coordinate table report is generated, **Then** point names, easting, northing, and elevation (if any) match attribute data.
2. **Given** a traverse result, **When** traverse report is generated, **Then** legs, bearings, distances, and closure summary are included.
3. **Given** parcel polygons, **When** area report is generated, **Then** parcel ID, area, and perimeter match map measurements.
4. **Given** any report type, **When** exported to PDF or Excel, **Then** formatting is suitable for official submission without manual rework.
5. **Given** report generation on large datasets, **When** processing runs, **Then** progress is shown via existing task queue patterns.

---

### User Story 11 - Label, Symbolize, and Start from Templates (Priority: P3)

The engineer applies dynamic labels with collision avoidance and scale-dependent visibility; places survey symbols (boundary markers, trees, utilities, etc.); starts new projects from templates for cadastre, planning, engineering, or construction workflows; extends symbol libraries via plugins.

**Why this priority**: Professional appearance and standardized project setup reduce repetitive setup time.

**Independent Test**: Label a point layer at multiple zoom levels; verify declutter; apply survey symbol; create project from cadastre template with predefined layers and styles.

**Acceptance Scenarios**:

1. **Given** labeled features, **When** the user zooms in/out, **Then** labels appear, hide, or simplify per scale rules without unreadable overlap.
2. **Given** symbol library, **When** a survey point symbol is placed, **Then** it renders at correct size and rotation and appears in legend.
3. **Given** project templates, **When** user selects cadastre template, **Then** layer structure, CRS, and default styles are initialized.
4. **Given** a plugin providing custom symbols, **When** registered, **Then** symbols appear in library without core code changes.
5. **Given** label priority settings, **When** collision occurs, **Then** higher-priority labels remain visible.

---

### User Story 12 - Prepare DWG and Future Data Pipelines (Priority: P3)

The product owner or integrator configures DWG import/export through a pluggable adapter architecture supporting multiple backends without locking to a single vendor. Interfaces are defined for LiDAR point clouds and cloud-optimized raster pipelines for Phase 5 without delivering full parsers or renderers in Phase 4.

**Why this priority**: DWG is unavoidable in Vietnamese AEC/survey markets, but parser choice is an integration decision. LiDAR and COG are strategic but deferred.

**Independent Test**: Register a stub DWG adapter; verify import/export UI routes through adapter interface with clear messaging; verify LiDAR/COG entries show preparation stubs only.

**Acceptance Scenarios**:

1. **Given** no DWG adapter configured, **When** user attempts DWG import, **Then** system explains available adapter options without crashing.
2. **Given** a configured DWG adapter (test double), **When** import is invoked, **Then** call flows through adapter contract and returns normalized internal features.
3. **Given** LiDAR or COG capability, **When** accessed in Phase 4, **Then** only interface stubs and documentation are present.
4. **Given** adapter swap, **When** backend changes, **Then** user-facing workflows remain unchanged.
5. **Given** cloud converter adapter, **When** user opts in, **Then** data handling follows documented privacy and consent rules.

---

### Edge Cases

- DXF files with non-UTF text encoding or missing code pages → detect encoding issues and offer replacement or skip with report.
- Extremely large DXF (100k+ entities) → streaming import with progress; map may show progressive rendering cap with full data in analytical store.
- Mixed units in legacy DXF → detect unit mismatch and block silent display until user confirms.
- COGO near zone boundaries in VN-2000 → warn when coordinates fall outside selected zone valid range.
- Parcel split along boundary shared with locked adjacent parcel → respect lock and topology rules.
- Snap to nearly coincident vertices → documented merge tolerance; avoid duplicate points.
- Print layout at scales where label density exceeds legibility → warn user before export.
- DWG adapter timeout or external service failure → retry and fail with actionable message.
- Topology repair on cadastral data → repair suggestions never auto-commit without user approval.

## Requirements *(mandatory)*

### Functional Requirements

#### Architecture & Compatibility (cross-cutting)

- **FR-001**: Phase 4 MUST extend Phase 1–3 architecture without breaking existing import, attribute table, coordinate transform, or export workflows.
- **FR-002**: All heavy CAD parsing, COGO batch computation, topology operations, report generation, and large DXF export MUST run in background workers—not on the primary UI thread.
- **FR-003**: New engines MUST expose stable service interfaces swappable behind a high-performance compute bridge without UI rewrites.
- **FR-004**: Plugins MUST be able to register symbols, report templates, DWG adapters, and COGO extensions through existing extension points.
- **FR-005**: Phase 4 MUST NOT require server-side processing for core capabilities; optional cloud DWG conversion MAY be offered as an explicit opt-in adapter.

#### DXF Import (Module 1)

- **FR-010**: System MUST import DXF versions R12, 2000, 2004, and 2007.
- **FR-011**: System MUST read POINT, LINE, LWPOLYLINE, POLYLINE, CIRCLE, ARC, TEXT, MTEXT, INSERT, BLOCK, HATCH, and DIMENSION entities.
- **FR-012**: Import MUST preserve CAD layer name, color, linetype, lineweight, scale, rotation, and block transform metadata.
- **FR-013**: Import MUST support block definitions and inserts including nested blocks.
- **FR-014**: Import MUST report unsupported entities without failing entire file when partial import is safe.

#### DXF Export (Module 2)

- **FR-020**: System MUST export POINT, LINE, POLYLINE, TEXT, and BLOCK entities to DXF.
- **FR-021**: Export MUST preserve layer, color, lineweight, linetype, scale, and rotation metadata.
- **FR-022**: Export MUST write metric units and honor project VN-2000 (or user-selected export CRS).
- **FR-023**: Exported DXF MUST open in AutoCAD-compatible software with correct zoom extents.
- **FR-024**: Export MUST support scope selection consistent with Phase 3 export patterns.

#### DWG Architecture (Module 3)

- **FR-030**: System MUST define a DWG adapter interface supporting import, export, capability probe, and version metadata.
- **FR-031**: System MUST support pluggable backends without hard dependency on a single vendor library.
- **FR-032**: Phase 4 MUST ship adapter contracts and at least one stub or test adapter; full DWG parser is NOT required.
- **FR-033**: UI MUST route DWG operations through the adapter layer with clear status when no backend is configured.

#### COGO Engine (Module 4)

- **FR-040**: System MUST provide unified COGO covering bearing, azimuth, traverse, resection, intersection, forward/inverse, coordinate-from-distance, coordinate-from-bearing, deflection, circular curve, spiral curve, offset, station, and chainage.
- **FR-041**: COGO MUST validate inputs and return structured results with closure metrics and error codes.
- **FR-042**: COGO results MUST be applicable to map features, draft points, or reports.
- **FR-043**: COGO engine interface MUST allow future high-precision implementations without changing user workflows.

#### Survey Tools (Module 5)

- **FR-050**: System MUST provide interactive measurement for distance, area, perimeter, bearing, azimuth, slope, elevation (when available), coordinate pick, profile, and cross-section.
- **FR-051**: System MUST maintain measurement history for the session.
- **FR-052**: Measurements MUST respect project CRS display conventions.

#### Parcel Editor (Module 6)

- **FR-060**: Users MUST be able to split, merge, adjust boundaries, and move/add/delete vertices with undo/redo.
- **FR-061**: Parcel editing MUST integrate snapping and topology validation before commit.
- **FR-062**: Split/merge MUST preserve area within documented tolerance.

#### Topology Engine (Module 7)

- **FR-070**: System MUST provide union, difference, buffer, intersection, polygon split, polygon merge, validation, and repair.
- **FR-071**: Topology operations MUST run in background workers for non-trivial inputs.
- **FR-072**: Topology engine interface MUST be replaceable without UI changes.

#### Snapping (Module 8)

- **FR-080**: System MUST support vertex, edge, midpoint, endpoint, intersection, grid, angle, distance snap, and dynamic guides.
- **FR-081**: Snap settings MUST be toggleable with visual acquisition feedback.
- **FR-082**: Snapping MUST apply during draw, edit, parcel, and COGO pick workflows.

#### Map Editor (Module 9)

- **FR-090**: Users MUST be able to create, delete, and modify feature geometry.
- **FR-091**: Users MUST be able to copy, paste, rotate, scale, move, mirror, offset, trim, extend, fillet, chamfer, explode, and join features.
- **FR-092**: Edit operations MUST integrate command bus for undo/redo.

#### Label Engine (Module 10)

- **FR-100**: System MUST render dynamic labels with collision detection, decluttering, scale-dependent visibility, rotation, halo, and priority.
- **FR-101**: Label rules MUST be configurable per layer or style.

#### Symbol Library (Module 11)

- **FR-110**: System MUST provide extensible survey symbol library (survey point, boundary marker, tree, utility, road, drainage).
- **FR-111**: Users MUST be able to place, rotate, and scale point symbols on the map.

#### Template System (Module 12)

- **FR-120**: System MUST ship templates for survey, cadastre, planning, engineering, and construction.
- **FR-121**: Users MUST be able to save and reuse custom templates.

#### CAD Layer Manager (Module 13)

- **FR-130**: System MUST provide freeze, lock, color, filter, group, layer state, visibility, lineweight, linetype, and transparency controls.
- **FR-131**: Layer states MUST be saveable and restorable within a project.

#### Print Engine (Module 14)

- **FR-140**: System MUST provide print layout with map frame, north arrow, scale bar, legend, coordinate grid, and title block.
- **FR-141**: System MUST export layouts to PDF at A4, A3, A2, A1, A0, and custom sizes.

#### Survey Report (Module 15)

- **FR-150**: System MUST generate coordinate, bearing, area, traverse, parcel, and consolidated survey reports.
- **FR-151**: Reports MUST export to PDF, Excel, and CSV.
- **FR-152**: Report data MUST stay consistent with map features and COGO results.

#### LiDAR & COG Preparation (Modules 16–17 — interfaces only)

- **FR-160**: System MUST define point cloud layer interfaces (LAS, LAZ, EPT, COPC) without production parsing or rendering in Phase 4.
- **FR-170**: System MUST define raster/COG service interfaces without production streaming or terrain rendering in Phase 4.

#### Rust Modules, Performance & QA (Modules 18–20)

- **FR-180**: System MUST standardize swappable bridge contracts for COGO, geometry, topology, survey, projection, and CAD engines.
- **FR-190**: System MUST apply worker pool, streaming parsers, progressive rendering, caching, and cancellable background tasks for CAD/COGO workloads.
- **FR-200**: Project MUST include sample datasets and automated tests for DXF, COGO, topology, snap, and reports.

#### Explicitly Out of Scope for Phase 4

- **FR-210**: Phase 4 MUST NOT deliver production LiDAR rendering, LAS/LAZ parsers, COPC streaming, COG/GeoTIFF rendering, terrain, mesh, or BIM.
- **FR-211**: Phase 4 MUST NOT replace Phase 3 analytical database or VN-2000 batch transform—must integrate with them.

### Key Entities

- **CAD Drawing Import**, **CAD Layer**, **CAD Entity**, **COGO Job**, **Survey Measurement**, **Parcel Edit Operation**, **Topology Operation Job**, **Snap Configuration**, **Edit Command**, **Label Rule**, **Survey Symbol**, **Project Template**, **Layer State Snapshot**, **Print Layout**, **Survey Report**, **DWG Adapter Registration**, **Point Cloud Layer Stub**, **Raster Service Stub**.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users import representative DXF drawings (mixed entities, 10+ CAD layers) with correct display within 2 minutes for files up to 50 MB on a typical office laptop.
- **SC-002**: DXF round-trip: 100 control points deviate no more than 1 mm in VN-2000 grid after import → export → reimport.
- **SC-003**: COGO reference test suite achieves 100% pass within 5 mm horizontal tolerance.
- **SC-004**: Interactive area measurement matches certified area report within 0.1% tolerance.
- **SC-005**: Parcel split/merge passes topology validation with zero unresolved gaps or overlaps.
- **SC-006**: Trim, extend, and snap-assisted capture completed in under 5 minutes without external CAD software.
- **SC-007**: A3 PDF print layout has legible scale bar, north arrow, and grid at 100% zoom.
- **SC-008**: Traverse report matches reference report for the same input data.
- **SC-009**: DXF import of ≥ 20,000 entities shows progress every 5 seconds and remains cancellable.
- **SC-010**: 90% of Phase 4 automated test scenarios pass in CI on sample data.

## Assumptions

- Target users are Vietnamese cadastral and topographic survey engineers.
- Phase 3 is complete and stable on `003-geospatial-processing-engine`.
- VN-2000 metric grid remains primary deliverable CRS.
- DXF is mandatory production format; DWG uses adapter architecture in Phase 4.
- LiDAR, COG, terrain, mesh, and BIM are deferred to Phase 5 (interfaces only).
- AutoCAD compatibility validated with AutoCAD or RealDWG-compatible viewers.
- Browser deployment (Chrome/Edge recommended) with background workers for heavy work.

## Dependencies

- **Phase 1**: Shell, map, project store, command bus, event bus, plugins, workers.
- **Phase 2**: Import engine, feature store, layer sync, selection, task queue.
- **Phase 3**: VN-2000 engine, geometry foundations, spatial index, export, DuckDB attributes, validation, compute bridge interfaces.
