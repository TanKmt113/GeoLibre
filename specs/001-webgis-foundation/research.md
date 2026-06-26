# Research: WebGIS Foundation Platform (Phase 1)

**Branch**: `001-webgis-foundation` | **Date**: 2026-06-26

## R1 — Product placement in GeoLibre monorepo

**Decision**: Deliver Phase 1 as a new browser-first app `apps/geolibre-survey` with supporting packages under `packages/survey-*`, parallel to `apps/geolibre-desktop`.

**Rationale**:
- Spec assumes a specialized surveying GIS product without refactoring the existing general-purpose desktop app.
- GeoLibre already uses npm workspaces (`apps/*`, `packages/*`, `workers/*`); a new app integrates with existing CI (`npm run build`, `npm run test:frontend`) with minimal disruption.
- Patterns from `@geolibre/map`, `@geolibre/core`, and `@geolibre/plugins` inform design but are not imported directly in Phase 1 to avoid coupling to legacy store shape.

**Alternatives considered**:
- *Refactor `geolibre-desktop` in place* — rejected: high regression risk, Tauri/Jupyter/embed concerns unrelated to surveying foundation.
- *Fully standalone repo* — rejected: user specified "built on GeoLibre" and workspace is already GeoLibre.

---

## R2 — Package manager (pnpm vs npm)

**Decision**: Use **npm workspaces** for Phase 1; defer pnpm migration to a follow-up infrastructure task.

**Rationale**:
- Root `package.json`, `package-lock.json`, and CI scripts are npm-based.
- Adding pnpm mid-feature would require lockfile dual-maintenance and CI changes unrelated to foundation delivery.
- New packages register under existing `"workspaces": ["apps/*", "packages/*"]`.

**Alternatives considered**:
- *pnpm immediately* — rejected for Phase 1 scope; documented as future migration with `pnpm-workspace.yaml` mapping same globs.

---

## R3 — State management architecture

**Decision**: **Zustand** with slice composition:
- `useAppStore` — global app settings, theme, language, layout, notifications, task queue.
- `useProjectStore` — active project, layers, dock layout (persisted subset).
- `useCommandStore` — undo/redo stacks (via `zustand-middleware` temporal pattern, same approach as `@geolibre/core`).

**Rationale**:
- Stakeholder-mandated Zustand; proven in GeoLibre core.
- Separating app vs project stores clarifies localStorage persistence boundaries (FR-015, FR-016).
- Temporal middleware gives undo/redo without custom history for every command.

**Alternatives considered**:
- *Single monolithic store* — rejected: harder to persist project slice independently.
- *TanStack Query as primary store* — rejected for synchronous UI state; Query reserved for async worker/job polling.

---

## R4 — Async data & worker job polling

**Decision**: **TanStack Query v5** for worker job status, project list hydration, and future data fetching.

**Rationale**:
- Stakeholder requirement; natural fit for polling worker progress and cache invalidation on `WorkerFinished` events.
- Keeps Zustand free of transient fetch/cache concerns.

**Alternatives considered**:
- *Zustand-only async* — rejected: reinvents caching, deduplication, and stale-state handling.

---

## R5 — Map engine integration

**Decision**: **MapLibre GL JS v5** via `@survey/map` package; reuse OpenFreeMap/CARTO basemap URLs from GeoLibre defaults.

**Rationale**:
- Stakeholder-mandated; GeoLibre already ships MapLibre 5.x.
- Phase 1: 2D map with NavigationControl, ScaleControl, custom compass, FPS overlay (`maplibre-gl-fps` or lightweight `requestAnimationFrame` counter).
- deck.gl dependency declared in `@survey/map` but only stubbed export for 3D readiness (FR-005).

**Alternatives considered**:
- *Import `@geolibre/map` directly* — rejected: tightly coupled to `GeoLibreLayer` types and desktop-specific sync; cleaner boundary for surveying app.

---

## R6 — Desktop GIS dock layout

**Decision**: **`react-resizable-panels`** for resize/collapse; **`@dnd-kit/core`** for panel drag-to-dock zones.

**Rationale**:
- Battle-tested resize semantics with min/max panel sizes (edge case: minimum width).
- dnd-kit provides accessible drag without heavy dependencies.
- Layout state serialized to `DockLayout` entity for project persistence.

**Alternatives considered**:
- *Golden Layout* — rejected: older API, harder Tailwind integration.
- *Fully custom drag* — rejected: accessibility and snap-zone complexity.

---

## R7 — Web Worker architecture

**Decision**: Central **`WorkerManager`** in `@survey/workers` with typed `postMessage` protocol; optional **Comlink** wrapper for Phase 2+ workers.

**Rationale**:
- GeoLibre uses raw `Worker` + `postMessage` (e.g., OSM PBF loader); consistent pattern.
- Phase 1 ships stub workers (`coordinate`, `duckdb`, `cad`, `lidar`, `raster`) returning mock progress.
- Manager enforces: no heavy work on main thread (FR-017).

**Alternatives considered**:
- *Comlink everywhere in Phase 1* — rejected: extra abstraction before real worker APIs exist.
- *Service Worker for compute* — rejected: wrong tool for CPU-bound GIS tasks.

---

## R8 — WASM integration boundary

**Decision**: `packages/survey-wasm` with:
- `WasmLoader` — dynamic `import()` of `.wasm` + JS glue.
- `WasmBridge` — typed async call surface.
- `wasm/` directory in app for future Rust artifacts; Phase 1 exports no-op stubs.

**Rationale**:
- Satisfies FR-020/FR-021 without Rust toolchain in CI for Phase 1.
- vite-plugin-wasm + vite-plugin-top-level-await for future bundling.

**Alternatives considered**:
- *wasm-pack in Phase 1* — rejected: no real algorithms yet.

---

## R9 — Plugin system design

**Decision**: New `@survey/plugins` package inspired by `@geolibre/plugins` but simplified for Phase 1:
- `registerModule`, `registerTool`, `registerLayerType`, `registerSidebar`, `registerToolbarButton`, `registerContextMenuItem`, `registerCommand`.
- Plugins are ES modules loaded at bootstrap from `apps/geolibre-survey/src/plugins/` and `public/plugins/`.

**Rationale**:
- FR-022–FR-024 require extension without core edits; GeoLibre plugin manager validates the pattern.
- Reference plugin `hello-survey` demonstrates all registration types.

**Alternatives considered**:
- *Reuse `@geolibre/plugins` types* — rejected: API surface mismatch (survey-specific registrations).

---

## R10 — Command bus & event bus

**Decision**:
- **Command bus**: `CommandBus` class with `execute`, `undo`, `redo`; commands implement `SurveyCommand` interface; integration with Zustand temporal.
- **Event bus**: typed **pub/sub** via `EventBus<TEventMap>` using `Map<event, Set<handler>>` with unsubscribe tokens — not Node `EventEmitter`.

**Rationale**:
- FR-025–FR-027 explicit requirements.
- Typed event map enables IDE autocomplete and contract tests.
- Commands emit events after successful execution for decoupled UI updates.

**Alternatives considered**:
- *mitt* — viable but less type-safe for large event catalogs.
- *RxJS* — rejected: heavy dependency for Phase 1.

---

## R11 — UI component library

**Decision**: New `@survey/ui` — Tailwind CSS v4 + CSS variables for design tokens; headless primitives only where needed (e.g., `@radix-ui/react-dialog` for a11y); **no** full shadcn copy from `@geolibre/ui`.

**Rationale**:
- Stakeholder: "Không dùng component library lớn" — avoid importing entire Radix/shadcn suite.
- Theming via CSS variables satisfies FR-030; dark/light/system via `class` strategy on `<html>`.

**Alternatives considered**:
- *Reuse `@geolibre/ui`* — rejected: Radix-heavy, styled for existing desktop chrome not surveying layout.

---

## R12 — Routing

**Decision**: **React Router v7** with routes:
- `/` — project gallery (create/open)
- `/workspace/:projectId` — main GIS workspace
- `/settings` — optional global settings modal route

**Rationale**:
- Stakeholder requirement; clean separation project selection vs workspace.
- Deep-linking for future share URLs.

---

## R13 — Persistence (localStorage)

**Decision**:
- Key namespace: `geolibre-survey:v1:`
- `ProjectRepository` — CRUD projects as JSON blobs with schema version field.
- `SettingsRepository` — global app settings separate from project.
- Zustand `persist` middleware for app settings; explicit save for projects (user-triggered + optional debounced auto-save).

**Rationale**:
- FR-014–FR-016; matches spec assumptions.
- Version field handles edge case: newer schema (spec edge cases).

**Alternatives considered**:
- *IndexedDB* — deferred: larger quota needed for future data; Phase 1 metadata is small.

---

## R14 — Internationalization

**Decision**: **react-i18next** with `vi` (default) and `en` catalogs in `apps/geolibre-survey/src/i18n/locales/`.

**Rationale**:
- SC-008; GeoLibre desktop already uses same stack — team familiarity.

---

## R15 — Logging

**Decision**: `@survey/core/logging` — categorized loggers (`debug`, `worker`, `gis`, `performance`) with level gating from settings; no `console.log` in production paths (use logger wrapper).

**Rationale**:
- FR-032; aligns with workspace Rule 3.

---

## R16 — Testing strategy

**Decision**:
- **Unit**: Node built-in test runner + `tsx` (match root `npm run test:frontend` pattern) for command bus, event bus, stores, repositories.
- **Component**: Testing Library for critical UI (layer tree, dock) — add in Phase 1 if time, else Phase 1.1.
- **E2E**: Playwright smoke tests under `e2e/survey/` (project create, layer add, undo).

**Rationale**:
- Consistent with existing GeoLibre CI gates.

---

## R17 — Performance targets

**Decision**:
- Map interaction: target **30+ FPS** (spec assumption); FPS overlay for diagnostics.
- UI mutations: **&lt;100ms** feedback (SC-002) via synchronous Zustand updates.
- Main thread blocks: **&lt;50ms** (SC-004); `performance.now()` guards in dev mode for command execution.

**Rationale**:
- Directly maps to success criteria.

---

## R18 — Future module interfaces (stubs only)

**Decision**: Define TypeScript interfaces in `@survey/core/interfaces/`:
`DuckDBEngine`, `ProjEngine`, `GeometryEngine`, `DxfParser`, `DxfWriter`, `DwgConverter`, `JstsEngine`, `TurfEngine`, `LoadersGlAdapter`, `DeckGlAdapter`, `GeoTiffEngine`, `PointCloudEngine`, `CogEngine`, `Vn2000Engine` — all Phase 1 implementations are `NotImplementedStub`.

**Rationale**:
- FR-035 without scope creep.

---

## Resolved clarifications

| Unknown | Resolution |
|---------|------------|
| Greenfield vs extend desktop | New app + packages (R1) |
| pnpm vs npm | npm Phase 1 (R2) |
| Dock library | react-resizable-panels + dnd-kit (R6) |
| Worker protocol | WorkerManager + postMessage (R7) |
| UI library source | New @survey/ui (R11) |
