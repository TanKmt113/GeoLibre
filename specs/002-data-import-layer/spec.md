# Feature Specification: Data Import & Layer Engine (Phase 2)

**Feature Branch**: `002-data-import-layer`  
**Created**: 2026-06-26  
**Status**: Draft  
**Input**: User description: "Phase 2 — extend the Phase 1 WebGIS foundation with a complete browser-based GIS data import system, unified import engine, layer engine, attribute table, map feature interaction, file preview, background workers for all parsing, style system architecture, and plugin-based importer registration. Supports GeoJSON, TopoJSON, KML, GPX, CSV, Excel; prepares interfaces for Shapefile, FileGDB, and GeoPackage without full implementation. Excludes DuckDB WASM, PROJ WASM, DXF, DWG, LiDAR, COG, and full binary GIS parsers."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Import GIS Files via Drag-and-Drop or File Picker (Priority: P1)

A Vietnamese surveying engineer drags one or more GIS files onto the map or selects them through a file picker. Before data is added to the project, they review a preview showing file name, size, detected geometry type, feature count, coordinate reference (when available), a map preview, and validation results. After confirming, each valid file becomes a new layer automatically without freezing the interface.

**Why this priority**: Importing field and office data is the primary reason engineers open a GIS application. Without reliable, non-blocking import, the Phase 1 workspace cannot deliver real surveying workflows.

**Independent Test**: Drop sample GeoJSON, KML, GPX, CSV, and Excel files onto the map; verify preview appears, validation messages are clear, and confirmed imports create layers while the UI remains responsive. Delivers end-to-end data ingestion.

**Acceptance Scenarios**:

1. **Given** an open project workspace, **When** the user drags a supported file onto the map canvas, **Then** an import preview dialog opens showing file metadata and validation status before the layer is created.
2. **Given** the import preview is displayed, **When** the user confirms a valid file, **Then** a new layer with a unique identifier is added to the layer tree and its geometry appears on the map.
3. **Given** multiple supported files are dropped at once, **When** import completes, **Then** each valid file produces a separate layer and invalid files are reported without blocking other imports.
4. **Given** a file picker is used instead of drag-and-drop, **When** the user selects one or more files, **Then** the same preview-and-confirm flow applies as for drag-and-drop.
5. **Given** parsing runs in the background, **When** a large file is being processed, **Then** the user can continue panning, zooming, and using panels without the interface locking up.

---

### User Story 2 - Import Tabular Data with Coordinate Mapping (Priority: P1)

The engineer imports CSV or Excel files that contain coordinate columns rather than native geometry. They choose delimiter and text encoding for CSV, select a worksheet for Excel, map X and Y columns (and optional Z), preview the resulting points, and create a point layer on the map.

**Why this priority**: Surveying offices frequently exchange coordinates in spreadsheets and delimited text. Supporting column mapping unlocks a large share of real-world data without requiring pre-converted GeoJSON.

**Independent Test**: Import sample CSV (comma- and semicolon-delimited) and Excel workbooks with multiple sheets; map coordinate columns and verify point layers render with correct extent. Delivers tabular-to-spatial conversion in-browser.

**Acceptance Scenarios**:

1. **Given** a CSV file, **When** the user opens the import preview, **Then** they can choose delimiter, encoding (UTF-8 or ANSI), and preview parsed rows before import.
2. **Given** an Excel workbook with multiple sheets, **When** the user selects a sheet, **Then** column headers are shown for coordinate mapping.
3. **Given** mapped X and Y columns, **When** the user confirms import, **Then** a point layer is created and displayed on the map with automatically fitted bounds.
4. **Given** rows with missing or non-numeric coordinates, **When** validation runs, **Then** invalid rows are reported and excluded or flagged without crashing the application.

---

### User Story 3 - Manage Layers with Full GIS Operations (Priority: P1)

The engineer manages imported and user-created layers in the layer panel. Supported layer kinds include vector, raster, temporary, folder, and group. Each layer has a unique identifier. They can toggle visibility, adjust opacity, rename, remove, reorder, move layers between groups, zoom to layer extent, and inspect metadata (bounding box, projection, geometry type, feature count, source information, and statistics).

**Why this priority**: Imported data must be organized, inspected, and controlled like desktop GIS tools. A complete layer engine is the bridge between raw files and map display.

**Independent Test**: Import several files, group layers, rename and reorder them, toggle visibility and opacity, zoom to each layer, and verify metadata panel shows accurate bounds and counts. Delivers professional layer management with real data.

**Acceptance Scenarios**:

1. **Given** imported vector layers, **When** the user toggles visibility or adjusts opacity, **Then** the map display updates immediately and layer state persists in the project.
2. **Given** multiple layers, **When** the user creates a group or folder and moves layers into it, **Then** the tree structure reflects the hierarchy and supports collapse/expand.
3. **Given** a selected layer, **When** the user chooses "Zoom to Layer", **Then** the map view animates to that layer's bounding box.
4. **Given** a layer with known source file, **When** the user opens layer metadata, **Then** bounding box, projection (if known), geometry type, feature count, and source information are displayed.
5. **Given** a layer the user no longer needs, **When** they remove it, **Then** it disappears from the tree and map without affecting unrelated layers.

---

### User Story 4 - Explore Attributes in a Data Table (Priority: P2)

The engineer opens an attribute table for a vector layer. They search, sort, and filter records, navigate paginated results with smooth scrolling for large datasets, select one or more features, and see the corresponding features highlighted on the map. They can zoom to a selected feature. Attribute editing is available in a mock mode (changes appear in the session but are not written back to the source file).

**Why this priority**: Attribute inspection is essential for surveying QA — verifying point names, codes, elevations, and survey metadata alongside map location.

**Independent Test**: Import a GeoJSON layer with 1,000+ features; open attribute table, search and filter, select rows, and verify map highlight and zoom-to-feature. Delivers attribute-driven map exploration.

**Acceptance Scenarios**:

1. **Given** a vector layer with attributes, **When** the user opens the attribute table, **Then** columns and rows load with search, sort, filter, and pagination controls.
2. **Given** a large attribute set, **When** the user scrolls through records, **Then** only visible rows are rendered (virtual scroll) and interaction remains smooth.
3. **Given** a selected table row, **When** selection changes, **Then** the corresponding map feature is highlighted and can be zoomed to individually.
4. **Given** mock edit mode, **When** the user changes an attribute value, **Then** the table and feature popup reflect the change for the current session only.

---

### User Story 5 - Interact with Map Features (Priority: P2)

The engineer clicks and hovers over map features to see popups and tooltips, selects single or multiple features, draws a box on the map to select features within an area, fits the view to selected features, and sees a brief visual flash when a feature is focused from the table or search.

**Why this priority**: Map–attribute linkage is core to GIS analysis. Engineers must identify, compare, and inspect features spatially and tabularly in one workflow.

**Independent Test**: Import a vector layer, click features for popups, box-select multiple features, verify highlight state syncs with attribute table selection. Delivers interactive feature inspection.

**Acceptance Scenarios**:

1. **Given** a visible vector layer, **When** the user clicks a feature, **Then** a popup shows key attributes and the feature is highlighted.
2. **Given** the pointer moves over features, **When** hover is enabled, **Then** a tooltip shows concise attribute summary without blocking map navigation.
3. **Given** multi-select mode, **When** the user selects additional features, **Then** all selected features remain highlighted and listed in the selection context.
4. **Given** box-select mode, **When** the user draws a rectangle on the map, **Then** all features intersecting the box are added to the current selection.
5. **Given** one or more selected features, **When** the user chooses fit-to-selection, **Then** the map zooms to the combined bounds of selected features.
6. **Given** a feature focused from the attribute table, **When** focus is applied, **Then** a brief visual flash draws attention to that feature on the map.

---

### User Story 6 - Track Import Progress and Recover from Errors (Priority: P2)

During import, the engineer sees progress for each file and background task. Successful imports show confirmation; failures show actionable error messages (wrong encoding, unknown CRS, invalid geometry, corrupted or empty file). They can cancel an in-progress import or retry a failed one without restarting the application.

**Why this priority**: Field data is messy. Clear progress and error recovery prevent data loss and build trust in browser-based processing.

**Independent Test**: Import valid and intentionally invalid sample files; observe progress notifications, cancel a long import mid-way, retry a failed import. Delivers resilient import UX.

**Acceptance Scenarios**:

1. **Given** a file is being parsed in the background, **When** processing advances, **Then** progress is shown in the task/notification area with percentage or stage labels.
2. **Given** a successful import, **When** processing completes, **Then** a success notification appears and the new layer is listed in the layer tree.
3. **Given** a file with wrong encoding, invalid CRS, bad geometry, corruption, or zero features, **When** validation fails, **Then** a specific error message is shown and the application continues running normally.
4. **Given** an in-progress import, **When** the user cancels, **Then** processing stops, partial layers are not left in an inconsistent state, and a cancellation notice is shown.
5. **Given** a failed import, **When** the user chooses retry, **Then** the import restarts from preview or file selection without reloading the application.

---

### User Story 7 - Extend Import via Plugins (Priority: P3)

A plugin developer registers a new importer for a custom or future format through the existing plugin architecture. Once registered, the new format appears in the unified import flow (detection, preview, validation, layer creation) without modifying core application code.

**Why this priority**: Surveying organizations use varied formats. A registry-based import engine keeps Phase 2 maintainable and aligns with the Phase 1 plugin model.

**Independent Test**: Load a reference plugin that registers a mock importer; drop a test file of that type and verify it flows through preview and layer creation. Delivers extensibility proof.

**Acceptance Scenarios**:

1. **Given** a plugin that registers an importer, **When** the application loads, **Then** the importer is available in the import pipeline alongside built-in formats.
2. **Given** a registered importer, **When** a matching file is detected, **Then** the plugin's parser is invoked through the same background-processing path as built-in formats.
3. **Given** a plugin importer that fails validation, **When** preview is shown, **Then** validation results follow the same UI pattern as built-in formats.

---

### User Story 8 - Apply Automatic and Configurable Layer Styles (Priority: P3)

After import, layers receive sensible default styles (e.g., random distinct colors, type-appropriate symbology for points, lines, and polygons). The style system supports points (circle, icon), lines (stroke, width), and polygons (fill, stroke, opacity), plus labels. Engineers can adjust basic style properties without a full style editor.

**Why this priority**: Imported layers must be immediately readable on the map. A style architecture prepares for richer theming in later phases without over-building UI now.

**Independent Test**: Import mixed geometry types; verify each layer renders with distinguishable default styles and basic property changes (color, opacity, width) update the map. Delivers visual clarity on import.

**Acceptance Scenarios**:

1. **Given** a newly imported vector layer, **When** it is added to the map, **Then** it receives an automatic default style appropriate to its geometry type.
2. **Given** multiple imported layers, **When** displayed together, **Then** layers use visually distinct colors so they can be told apart at a glance.
3. **Given** a selected layer, **When** the user changes basic style properties (color, opacity, stroke width, point radius), **Then** the map representation updates without re-importing data.
4. **Given** a layer with point features, **When** an icon or label is configured, **Then** the map shows the chosen icon or label text at point locations.

---

### Edge Cases

- What happens when the user drops an unsupported file type? The system rejects it with a clear message and does not create a layer.
- What happens when a dropped archive contains multiple recognizable files? Each supported file is queued for individual preview and import.
- What happens when a file exceeds the size threshold for full in-memory load? Progressive or chunked parsing is used; the user sees staged progress and partial preview where applicable.
- What happens when CRS metadata is missing or unrecognized? The layer imports using a declared or default geographic context, and the user is warned that spatial alignment may be incorrect.
- What happens when geometry is valid but empty (zero features)? Import is blocked with an explicit "empty file" message.
- What happens when the user imports the same file twice? A new layer with a new unique identifier is created; names may be deduplicated with a suffix.
- What happens when import is cancelled mid-parse? No orphan layer remains; memory used for partial results is released.
- What happens when the browser runs low on memory during a very large import? The user receives a graceful failure message with guidance to simplify or split the file; the application does not crash.
- What happens when Excel or CSV rows mix numeric and text in coordinate columns? Invalid rows are skipped or flagged in validation summary.
- What happens when TopoJSON contains multiple objects? The user can choose which object to import or the system imports the primary layer with a noted assumption.

## Requirements *(mandatory)*

### Functional Requirements

#### Import Engine

- **FR-001**: System MUST provide a unified import pipeline that detects file type, validates content, shows preview, and creates layers through a single extensible flow.
- **FR-002**: System MUST support importing GeoJSON, TopoJSON, KML, GPX, CSV, and Excel (.xlsx) entirely within the browser.
- **FR-003**: System MUST expose registration hooks so plugins can add new importers without changing core import logic.
- **FR-004**: System MUST run all file parsing and transformation as background tasks so the main interface remains responsive during import.
- **FR-005**: System MUST support importing multiple files in one action (drag-and-drop or multi-select file picker).
- **FR-006**: System MUST automatically create a new layer for each successfully imported file or logical dataset.
- **FR-007**: System MUST provide interfaces (contracts only, no full parser) for future ESRI Shapefile, FileGDB, and GeoPackage support.

#### File Preview & Validation

- **FR-008**: System MUST show an import preview before committing data, including file name, file size, geometry type, feature count, projection when available, map preview, and validation result.
- **FR-009**: System MUST validate imported data for empty files, corrupted structure, invalid geometry, encoding issues, and CRS problems before layer creation.
- **FR-010**: System MUST provide GeoJSON-oriented utilities to calculate bounds, count features, detect geometry type, validate structure, and expose a repair interface for invalid features (implementation may be stubbed).

#### Tabular Import (CSV & Excel)

- **FR-011**: System MUST allow CSV delimiter selection and encoding choice (UTF-8 and ANSI).
- **FR-012**: System MUST show a tabular preview for CSV and Excel before import.
- **FR-013**: System MUST allow Excel workbook sheet selection when multiple sheets exist.
- **FR-014**: System MUST allow users to map columns to X and Y (and optional Z) coordinates to create point layers from CSV and Excel.

#### Layer Engine

- **FR-015**: System MUST support layer types: vector, raster, temporary, folder, and group.
- **FR-016**: Each layer MUST have a globally unique identifier that persists for the life of the layer in a project.
- **FR-017**: Users MUST be able to control layer visibility, opacity, rename, remove, reorder, and move layers within the tree.
- **FR-018**: Users MUST be able to zoom the map to a layer's bounding box.
- **FR-019**: System MUST display layer metadata including bounding box, projection, geometry type, feature count, source information, and basic statistics.
- **FR-020**: System MUST extend the existing Phase 1 layer and project model rather than replacing it.

#### Map Display

- **FR-021**: System MUST render imported vector data on the map immediately after successful import.
- **FR-022**: System MUST automatically fit the map view to imported layer bounds when appropriate.
- **FR-023**: System MUST generate default styles on import, including distinct colors per layer and geometry-appropriate symbology.

#### Attribute Table

- **FR-024**: System MUST provide an attribute table view for vector layers with search, sort, filter, and pagination.
- **FR-025**: Attribute table MUST use virtual scrolling so large datasets remain usable without loading every row into the view at once.
- **FR-026**: Selecting a row in the attribute table MUST highlight the corresponding map feature and support zoom-to-feature.
- **FR-027**: System MUST support mock in-session attribute editing (changes visible in UI but not persisted to source files).

#### Map Interaction

- **FR-028**: Users MUST be able to click features to open an attribute popup.
- **FR-029**: Users MUST be able to hover features to see a tooltip summary.
- **FR-030**: System MUST support single and multi-feature selection on the map.
- **FR-031**: System MUST support box (rectangle) selection on the map to select features within an area.
- **FR-032**: Users MUST be able to fit the map view to currently selected features.
- **FR-033**: System MUST provide a brief visual flash when a feature is focused from the attribute table or search.

#### Style System

- **FR-034**: System MUST define a style architecture supporting point (circle, icon), line (stroke, width), and polygon (fill, stroke, opacity) properties plus labels.
- **FR-035**: Users MUST be able to adjust basic style properties without a full thematic style editor.

#### State & Notifications

- **FR-036**: System MUST extend application state to cover import jobs, layer data, feature selection, individual features, and background tasks.
- **FR-037**: System MUST show import and worker progress, success, error, cancellation, and retry affordances in the notification/task system built in Phase 1.
- **FR-038**: System MUST integrate import and layer mutations with the existing command and undo pathway where applicable (e.g., layer remove, rename, reorder).

#### Performance

- **FR-039**: System MUST support progressive import and lazy parsing for files too large to load entirely at once.
- **FR-040**: System MUST use chunked loading, memory caching, debounced UI updates, and object reuse patterns to remain responsive with large datasets (targeting millions of features through virtualization and chunking, not full memory load).
- **FR-041**: System MUST NOT load an entire oversized file into memory when chunked or progressive strategies are available.

#### Error Handling

- **FR-042**: System MUST handle wrong encoding, invalid CRS, invalid geometry, corrupted files, and empty files without crashing the application.
- **FR-043**: Every import failure MUST produce a user-readable message explaining the likely cause and next step.

#### Test Data & Extensibility

- **FR-044**: Project MUST include a `sample-data/` directory with representative GeoJSON, CSV, Excel, KML, and GPX files for manual and automated testing.
- **FR-045**: System MUST NOT implement in Phase 2: DuckDB WASM, PROJ WASM, DXF, DWG, LiDAR, COG, or complete Shapefile/GeoPackage parsers.

### Key Entities

- **Import Job**: A single import attempt for one file or dataset; tracks status (queued, running, completed, failed, cancelled), progress percentage, stage label, error message, and linked layer identifier.
- **Import Preview**: Pre-commit summary of a file including metadata, validation outcome, sample records or geometries, and user choices (encoding, delimiter, sheet, column mapping).
- **Importer Registration**: Plugin or built-in binding between a file pattern/type and a background parser with validation and preview adapters.
- **Layer**: A map content unit with unique identifier, type (vector, raster, temporary, folder, group), visibility, opacity, name, order, parent group, source reference, metadata, style reference, and bounding box.
- **Feature**: A single spatial record within a vector layer; has geometry, attribute key-value pairs, and a stable identifier for selection sync.
- **Selection State**: Current set of selected feature identifiers, selection mode (single, multi, box), and link to active layer.
- **Layer Metadata**: Bounding box, projection, geometry type, feature count, source file name/path reference, and computed statistics.
- **Style Definition**: Per-layer symbology rules for point, line, and polygon geometry including color, opacity, width, radius, icon, and label properties.
- **Attribute Table View**: Presentation state for search query, sort column/direction, active filters, current page, and visible row range.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can import a standard GeoJSON file (under 10 MB) from drop to visible map layer in under 30 seconds on a typical surveying workstation, with the interface remaining interactive throughout.
- **SC-002**: Users can import CSV and Excel coordinate files and see correctly positioned point layers without using external conversion tools.
- **SC-003**: 95% of imports from provided sample files complete successfully on first attempt with accurate feature counts matching source data.
- **SC-004**: Attribute tables with at least 10,000 features support scrolling and search with no perceptible UI freeze (interaction response under 200 ms for scroll and search input).
- **SC-005**: Users can select a feature from either the map or attribute table and see synchronized highlight in both views within one interaction.
- **SC-006**: Import failures (wrong encoding, bad CRS, invalid geometry, empty or corrupted file) always show a specific user-facing message and never crash or blank the application.
- **SC-007**: Plugin-registered importers participate in the same preview-and-import flow as built-in formats, demonstrable with at least one reference plugin importer.
- **SC-008**: Dropping five supported files at once creates up to five layers (one per valid file) with independent progress tracking.
- **SC-009**: Cancelling an in-progress import stops background work within 5 seconds and leaves no partial orphan layer in the project.
- **SC-010**: Layer metadata (bounds, feature count, geometry type) shown in the UI matches the imported source data for all sample test files.

## Assumptions

- Phase 1 WebGIS Foundation (workspace layout, map canvas, layer panel shell, project persistence, command bus, event bus, worker manager, plugin registry, notifications) is complete and this phase extends it without architectural replacement.
- Processing remains fully client-side in the browser; no backend upload or server-side conversion is required for Phase 2.
- Primary users are Vietnamese surveying engineers working on desktop browsers (≥1280×720) with local files from field and office workflows.
- Mock attribute editing is session-only; persisting edits to files or databases is out of scope for Phase 2.
- When CRS is missing, layers default to WGS 84 (EPSG:4326) with a user-visible warning unless the file format specifies otherwise.
- ANSI encoding for CSV refers to Windows-1252-compatible single-byte encodings common in legacy surveying exports.
- "Millions of features" is a design target achieved through chunking, virtualization, and progressive loading — not by holding all features in memory at once.
- Raster layers imported in Phase 2 may be limited to browser-displayable formats already supported by the map engine; advanced raster (COG, LiDAR) is deferred.
- Shapefile, FileGDB, and GeoPackage appear in the import UI only as future placeholders or plugin extension points, not as working importers.
- Sample data files are synthetic or anonymized and checked into the repository for repeatable QA.
- Style changes in Phase 2 cover basic symbology; advanced thematic mapping and rule-based styling are deferred to a later phase.

## Dependencies

- Phase 1 feature `001-webgis-foundation` must be implemented: application shell, map workspace, layer tree UI, project store, command bus, event bus, worker infrastructure, plugin API, and notification/task queue.
- Existing plugin registration pattern from Phase 1 is reused for `registerImporter()` extensions.
- Map display and layer sync from Phase 1 are extended to render real imported geometries rather than placeholder layers.

## Out of Scope (Phase 2)

- DuckDB WASM spatial SQL and in-browser analytics
- PROJ WASM coordinate reference transformations beyond display warnings and defaults
- DXF, DWG, LiDAR, and Cloud Optimized GeoTIFF (COG) import
- Complete ESRI Shapefile, FileGDB, and GeoPackage parsing (interface definitions only)
- Persisting attribute edits to source files or external databases
- Full thematic style editor or advanced labeling rules
- Server-side import, cloud storage integration, or multi-user collaboration
- Authentication, authorization, and role-based import permissions
