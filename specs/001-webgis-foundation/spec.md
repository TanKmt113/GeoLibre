# Feature Specification: WebGIS Foundation Platform (Phase 1)

**Feature Branch**: `001-webgis-foundation`  
**Created**: 2026-06-26  
**Status**: Draft  
**Input**: User description: "Phase 1 foundation architecture for a browser-based WebGIS platform for Vietnamese surveying engineers, built on GeoLibre. Delivers desktop-GIS layout, map canvas, layer management UI/state, project system (local storage), worker architecture, WASM readiness, plugin API, command bus, event bus, UI component library, theme/notification/logging/settings systems — without implementing CAD, coordinate conversion, LiDAR, COG, COGO, backend, or authentication."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open Map Workspace and Navigate (Priority: P1)

A Vietnamese surveying engineer opens the application in a desktop browser and lands in a professional GIS workspace with a fully interactive map. They can pan, zoom, rotate the view, switch between light and dark appearance, and read scale and orientation indicators. The workspace feels comparable to desktop GIS tools they already use (QGIS, ArcGIS Pro) rather than a simple web map.

**Why this priority**: Without a usable map canvas and navigation controls, no other GIS capability can be demonstrated or built upon. This is the visual and interaction core of the product.

**Independent Test**: Launch the app with no project loaded; verify map renders, navigation controls respond, theme toggles work, and status bar shows cursor position and scale. Delivers immediate value as a navigable map viewer.

**Acceptance Scenarios**:

1. **Given** the application is loaded in a supported desktop browser, **When** the user opens the default workspace, **Then** an interactive map is visible with pan and zoom working smoothly.
2. **Given** the map is displayed, **When** the user activates navigation controls (zoom in/out, compass, scale bar), **Then** each control updates the map view or displays accurate orientation/scale information.
3. **Given** the user prefers reduced eye strain, **When** they switch to dark appearance (or system appearance), **Then** the entire workspace including map chrome updates consistently without reload.
4. **Given** performance diagnostics are enabled, **When** the user views the map, **Then** frame-rate or performance indicators are visible for troubleshooting.

---

### User Story 2 - Manage Layers in the Layer Panel (Priority: P1)

The engineer organizes map content using a layer tree in the left sidebar. They can add placeholder layers of different types (base map, vector, raster, temporary, group), toggle visibility, adjust opacity, rename layers, and reorder them via drag-and-drop. Changes are reflected immediately in the layer tree state even though real geospatial data loading is not yet implemented.

**Why this priority**: Layer management is the primary mental model for GIS users. A complete layer UI and state model unblocks all future data-import modules.

**Independent Test**: Create a new project, add multiple layer types and a group, reorder and rename them, toggle visibility and opacity — all without importing real files. Delivers a credible layer-management experience.

**Acceptance Scenarios**:

1. **Given** an open project, **When** the user adds layers of each supported type, **Then** they appear in the layer tree with correct type indicators and default names.
2. **Given** multiple layers in the tree, **When** the user drags a layer to a new position or into a group, **Then** the tree order updates and persists in project state.
3. **Given** a visible layer, **When** the user toggles visibility or adjusts opacity, **Then** the layer state updates and is reflected in the UI immediately.
4. **Given** a selected layer, **When** the user renames it, **Then** the new name appears in the tree and in any selection context (e.g., property panel).

---

### User Story 3 - Work in Desktop GIS Layout with Dockable Panels (Priority: P2)

The engineer works in a multi-panel layout: left sidebar (layer panel), top toolbar, central map canvas, bottom status bar, and right property panel. Panels can be resized, collapsed, expanded, and dragged to dock positions. The layout remains usable on typical surveying workstation screen sizes (≥1280×720).

**Why this priority**: Professional surveying workflows depend on simultaneous access to layers, tools, properties, and map. A rigid layout would block adoption.

**Independent Test**: Resize, collapse, and drag each major panel; verify map canvas reflows and remains usable. Delivers desktop-GIS ergonomics without domain data.

**Acceptance Scenarios**:

1. **Given** the default layout, **When** the user collapses the left sidebar, **Then** the map canvas expands and the sidebar can be restored.
2. **Given** a dockable panel, **When** the user drags it to another dock zone, **Then** it snaps into place and retains its content.
3. **Given** the status bar is visible, **When** the user moves the cursor over the map, **Then** coordinates and relevant map context appear in the status bar.
4. **Given** a layer is selected, **When** the property panel is open, **Then** layer metadata and editable properties are shown.

---

### User Story 4 - Create, Open, and Save Projects Locally (Priority: P2)

The engineer creates a new project, works with layers and settings, closes the application, and reopens the same project from local storage. Project metadata (name, description, settings) and layer tree state are preserved. No server or account is required.

**Why this priority**: Projects anchor user work sessions. Local persistence validates the data model before cloud or file-system integrations.

**Independent Test**: Create project, modify layers and settings, close browser tab, reopen app and load project — state matches. Delivers session continuity.

**Acceptance Scenarios**:

1. **Given** no active project, **When** the user creates a new project with a name, **Then** a blank project workspace opens with default settings.
2. **Given** an active project with changes, **When** the user saves (explicitly or auto-save if enabled), **Then** project metadata and layer state are written to local storage.
3. **Given** saved projects exist, **When** the user opens a project from the project list, **Then** layer tree, settings, and layout preferences restore correctly.
4. **Given** an open project, **When** the user closes the project, **Then** they return to a project-selection or empty state without data loss from the last save.

---

### User Story 5 - Execute Actions via Commands with Undo/Redo (Priority: P3)

The engineer performs layer and project actions (e.g., delete layer, rename, reorder) through a unified command system. They can undo and redo recent operations. All user-initiated mutations flow through the command bus so future modules and plugins use the same pathway.

**Why this priority**: Command pattern is foundational for undo/redo, auditing, and plugin extensibility. Establishing it early prevents rework.

**Independent Test**: Perform a sequence of layer mutations, undo twice, redo once — tree state matches expectations.

**Acceptance Scenarios**:

1. **Given** a layer exists, **When** the user deletes it via toolbar or context action, **Then** the layer is removed and an undo entry is created.
2. **Given** recent commands exist, **When** the user triggers undo, **Then** the previous state is restored.
3. **Given** undone commands exist, **When** the user triggers redo, **Then** the undone state is reapplied.
4. **Given** a plugin registers a custom command, **When** invoked, **Then** it executes through the same command bus with consistent lifecycle hooks.

---

### User Story 6 - Receive Notifications and Monitor Background Work (Priority: P3)

The engineer sees toast messages for completed actions, progress indicators for long-running tasks, and a task queue showing pending background work. When workers are stubbed for future modules, progress events still surface in the UI.

**Why this priority**: Surveying workflows will involve heavy imports and conversions; notification patterns must exist before real workers land.

**Independent Test**: Trigger stub worker jobs; verify toast, progress bar, and queue update. Delivers feedback infrastructure.

**Acceptance Scenarios**:

1. **Given** a successful save, **When** the operation completes, **Then** a non-blocking success toast appears and auto-dismisses.
2. **Given** a background task is running, **When** progress updates are emitted, **Then** a progress indicator shows percentage or stage.
3. **Given** multiple queued tasks, **When** the user opens the task queue panel, **Then** pending, running, and completed tasks are listed with status.

---

### User Story 7 - Configure Application and Map Settings (Priority: P3)

The engineer adjusts application preferences: appearance (light/dark/system), language, map defaults, performance options, and placeholder coordinate-system preference. Settings persist across sessions.

**Why this priority**: Surveying tools require locale and display preferences; coordinate-system UI prepares for VN-2000 integration without implementing conversion.

**Independent Test**: Change each settings category, reload app, verify persistence.

**Acceptance Scenarios**:

1. **Given** the settings dialog, **When** the user changes language, **Then** UI labels update to the selected language.
2. **Given** performance settings, **When** the user toggles diagnostic logging, **Then** log verbosity changes without requiring restart where possible.
3. **Given** map settings, **When** the user sets default zoom or center, **Then** new projects inherit those defaults.

---

### Edge Cases

- What happens when local storage quota is exceeded during project save? User sees a clear error with guidance to free space or export; no silent data loss.
- What happens when the user opens a project saved with a newer schema version? App shows a readable compatibility message rather than crashing.
- What happens when a panel is resized below minimum usable width? Panel enforces minimum dimensions or auto-collapses.
- What happens when undo stack is empty and user presses undo? Action is ignored with no error dialog.
- What happens when a registered plugin fails to load? Core app remains functional; error is logged and surfaced in a dismissible notification.
- What happens when the browser tab is inactive during a background worker task? Progress state syncs when the tab becomes active again.
- What happens on viewport below 1280×720? Layout degrades gracefully (e.g., auto-collapse side panels) with a warning if critical UI is clipped.

## Requirements *(mandatory)*

### Functional Requirements

#### Map & Workspace

- **FR-001**: System MUST display an interactive map canvas supporting pan, zoom, and rotation in 2D mode.
- **FR-002**: System MUST provide navigation controls including zoom buttons, scale bar, and compass.
- **FR-003**: System MUST support light, dark, and system-linked appearance modes across the full workspace.
- **FR-004**: System MUST expose an optional performance diagnostic overlay (e.g., frame rate) toggled by user or developer setting.
- **FR-005**: System MUST reserve extension points for future 3D map mode without breaking the 2D layout.

#### Desktop GIS Layout

- **FR-006**: System MUST provide a desktop-GIS layout with left sidebar, top toolbar, central map canvas, bottom status bar, and right property panel.
- **FR-007**: Dockable panels MUST support resize, collapse, expand, and drag-to-dock behavior.
- **FR-008**: Status bar MUST display cursor map coordinates and contextual map information when available.

#### Layer Management (UI + State Only)

- **FR-009**: System MUST support layer types: base map, vector, raster, temporary, and group.
- **FR-010**: Users MUST be able to add, remove, rename, reorder (including drag-and-drop), and nest layers in a tree.
- **FR-011**: Users MUST be able to toggle layer visibility and adjust opacity per layer.
- **FR-012**: Layer panel and property panel MUST always reflect the same layer state without manual synchronization by the user.
- **FR-013**: System MUST NOT require real geospatial file import in Phase 1; placeholder layers are sufficient.

#### Project System

- **FR-014**: Users MUST be able to create, open, close, and save projects without a backend.
- **FR-015**: Project persistence MUST use browser local storage for metadata, layer tree, and project-level settings.
- **FR-016**: System MUST support project settings distinct from global application settings.

#### Extensibility — Workers

- **FR-017**: System MUST provide a worker manager that routes heavy processing off the main UI thread.
- **FR-018**: Worker manager MUST support registration of named worker types (e.g., coordinate, CAD, raster) with a consistent message contract.
- **FR-019**: Phase 1 MUST include worker infrastructure and stub workers; no real geoprocessing is required.

#### Extensibility — WASM

- **FR-020**: System MUST define a WASM integration boundary (loader, bridge, typed interface) so future engines (projection, geometry, COGO) can be added without architectural refactor.
- **FR-021**: Phase 1 MUST ship WASM folder structure and no-op or stub bindings only.

#### Extensibility — Plugins

- **FR-022**: System MUST expose a plugin API supporting registration of modules, tools, layers, sidebar panels, toolbar buttons, and context menu items.
- **FR-023**: Plugins MUST integrate through defined extension points without modifying core source files.
- **FR-024**: System MUST include at least one reference plugin demonstrating each registration type.

#### Command & Event Systems

- **FR-025**: All user-initiated state mutations MUST flow through a command bus implementing undo and redo.
- **FR-026**: System MUST provide a publish/subscribe event bus for domain events (e.g., layer added, map moved, worker finished).
- **FR-027**: Event bus MUST NOT rely on ad-hoc global callbacks; subscriptions MUST be typed and unsubscribable.

#### UI Component Library

- **FR-028**: System MUST include a shared UI library covering: button, panel, toolbar, dialog, dock, context menu, toast, loading overlay, floating window, inspector, and status bar.
- **FR-029**: UI components MUST be styled consistently and support light/dark appearance via design tokens.

#### Theme, Notifications, Logging, Settings

- **FR-030**: Theme system MUST use shared design tokens so light, dark, and system appearance stay visually consistent across all panels and controls.
- **FR-031**: Notification system MUST support toast messages, progress notifications, worker progress, and a task queue view.
- **FR-032**: Logging system MUST support categorized loggers (debug, worker, GIS operations, performance) with per-category enable/disable.
- **FR-033**: Settings MUST cover application, map, performance, language, and coordinate-system preference (placeholder only in Phase 1).

#### Architecture & Module Boundaries

- **FR-034**: Codebase MUST follow feature-based module layout where each domain module (map, layer, project, coordinate, CAD, etc.) is independently developable.
- **FR-035**: System MUST define interfaces for future integrations (DuckDB, PROJ, geometry engine, DXF, JSTS, Turf, loaders.gl, deck.gl, GeoTIFF, point cloud, COG, VN-2000) without implementing them in Phase 1.
- **FR-036**: Application MUST run entirely in the browser for Phase 1; no backend, database, or authentication.

#### Explicitly Out of Scope (Phase 1)

- **FR-037**: System MUST NOT implement CAD import/export, coordinate conversion, LiDAR, COG, area calculation, COGO, backend APIs, database persistence, or user authentication in Phase 1.

### Key Entities

- **Project**: Named work session containing metadata, settings, layer tree snapshot, and layout preferences; persisted locally.
- **Layer**: Node in the layer tree with type, name, visibility, opacity, ordering, parent group reference, and extensible metadata bag for future data binding.
- **LayerGroup**: Container layer holding child layers; supports nesting.
- **Command**: Named reversible action with execute/undo payloads; placed on undo/redo stacks.
- **Event**: Typed notification payload published on the event bus (e.g., `LayerAdded`, `MapMoved`).
- **WorkerJob**: Background task descriptor with id, type, status, progress, and result/error slot.
- **Plugin**: Registered extension providing tools, UI contributions, and optional commands; identified by unique plugin id.
- **AppSettings**: Global preferences (theme, language, performance, logging).
- **MapSettings**: Defaults for new projects (center, zoom, basemap preference).
- **DockLayout**: User panel arrangement state (sizes, collapsed flags, dock positions).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can open the workspace and complete basic map navigation (pan, zoom, theme switch) within 30 seconds of first load on a standard surveying workstation.
- **SC-002**: Layer tree operations (add, rename, reorder, visibility, opacity) reflect in the UI within 100 milliseconds of user action under typical projects (&lt;100 layers).
- **SC-003**: Project save and reload restores layer tree and settings with 100% fidelity for Phase 1 data fields in acceptance testing.
- **SC-004**: Main UI thread remains interactive (user can pan the map) while stub worker jobs run; no blocking operations exceeding 50 milliseconds on the UI thread during acceptance tests.
- **SC-005**: 90% of acceptance-test participants familiar with QGIS or ArcGIS Pro rate the layout as "familiar" or "very familiar" in a moderated usability session.
- **SC-006**: A reference plugin can register a toolbar button and sidebar panel without any core file modifications, verified by a plugin integration test.
- **SC-007**: Undo/redo correctly reverses and reapplies the last 20 layer mutations in automated tests with zero state corruption.
- **SC-008**: Application supports at least Vietnamese and English UI strings via the language setting.

## Assumptions

- **Target users**: Licensed surveying engineers and technicians in Vietnam; primary workflows are desktop-browser on workstations (≥1280×720, modern Chromium-based or Firefox browsers).
- **Product positioning**: Specialized surveying GIS platform inspired by GeoLibre capabilities; delivered as a new feature-based application within the GeoLibre monorepo (parallel to existing desktop app), reusing map-engine patterns where practical without mandating a full monorepo refactor in Phase 1.
- **Package management**: User-specified preference for pnpm; monorepo may adopt pnpm workspaces for the new app package while coexisting with existing npm workspaces during transition.
- **Data handling**: Phase 1 uses placeholder layers only; no real file import, geoprocessing, or coordinate transformation.
- **Persistence**: Browser local storage is sufficient for Phase 1; future phases may add file-based `.geolibre` project export and desktop file access.
- **3D mode**: Phase 1 prepares hooks and layout compatibility only; 3D rendering is not user-facing in Phase 1.
- **Coordinate system**: Settings UI shows VN-2000 as a future option; no conversion logic in Phase 1.
- **Security**: No authentication in Phase 1; local storage data is treated as user-owned on the device.
- **Performance target**: Smooth map interaction at 30+ FPS on recommended hardware; diagnostic overlay available for tuning.
- **Internationalization**: Vietnamese is the primary language; English is secondary for development and documentation.
- **Architectural constraints (stakeholder-mandated for Phase 1)**: Feature-based module boundaries; worker offloading for heavy tasks; WASM integration boundary; plugin, command, and event extension points; shared UI component library; browser-only execution. Specific technology choices (map engine, state management, styling) are deferred to the planning phase.
