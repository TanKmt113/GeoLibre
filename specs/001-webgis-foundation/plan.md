# Implementation Plan: WebGIS Foundation Platform (Phase 1)

**Branch**: `001-webgis-foundation` | **Date**: 2026-06-26 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-webgis-foundation/spec.md`

## Summary

Phase 1 delivers a **browser-only surveying GIS foundation** as a new GeoLibre monorepo application (`apps/geolibre-survey`) with supporting packages. The deliverable is not feature-complete GIS processing but a **production-grade skeleton**: desktop-GIS layout, MapLibre map canvas, layer manager (UI + state), local project persistence, worker manager (stubs), WASM bridge (stubs), plugin/command/event systems, Tailwind UI library, theme/notification/logging/settings — ready for Vietnamese surveying modules (VN-2000, CAD, LiDAR, COG) in later phases.

Technical approach: feature-based modules in the app shell; cross-cutting frameworks in `@survey/*` packages; Zustand for state; TanStack Query for async jobs; React Router for navigation; npm workspaces integration with existing CI.

## Technical Context

**Language/Version**: TypeScript 5.x / 6.x, Node 22+, React 19  
**Primary Dependencies**: MapLibre GL JS 5.x, deck.gl 9.x (stub), Zustand, TanStack Query v5, React Router v7, Tailwind CSS v4, react-i18next, react-resizable-panels, @dnd-kit/core  
**Storage**: Browser `localStorage` (project index + per-project JSON); no backend  
**Testing**: Node built-in test runner + tsx; Playwright e2e under `e2e/survey/`  
**Target Platform**: Modern desktop browsers (Chromium, Firefox); viewport ≥1280×720  
**Project Type**: Web application (monorepo workspace)  
**Performance Goals**: 30+ FPS map; &lt;100ms layer UI feedback; &lt;50ms main-thread blocks; undo stack 100 deep  
**Constraints**: No backend/auth/CAD/COGO/coordinate conversion in Phase 1; all heavy work via workers; SOLID + feature modules  
**Scale/Scope**: ~15 foundation subsystems, 1 reference plugin, 5 stub workers, 2 languages (vi/en)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| Constitution ratified | ⚠️ N/A | `.specify/memory/constitution.md` is template-only; interim gates from `CLAUDE.md` + spec |
| Library-first / module isolation | ✅ PASS | `@survey/*` packages with clear boundaries |
| Test coverage for contracts | ✅ PASS | Command bus, event bus, project repo unit tests planned |
| No secrets in repo | ✅ PASS | No auth Phase 1 |
| i18n for user strings | ✅ PASS | react-i18next vi/en |
| No console.log in production | ✅ PASS | Logger wrapper required |
| Branch workflow (no direct main) | ✅ PASS | Feature branch `001-webgis-foundation` |

**Post-design re-check**: All gates pass. No unjustified violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-webgis-foundation/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1 entities
├── quickstart.md        # Dev setup
├── contracts/           # API contracts
│   ├── plugin-api.md
│   ├── command-bus.md
│   ├── event-bus.md
│   ├── worker-manager.md
│   └── wasm-bridge.md
└── tasks.md             # Phase 2 (/speckit.tasks — not yet created)
```

### Source Code (repository root)

```text
apps/geolibre-survey/
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── package.json
├── public/
│   └── plugins/              # external plugin drop-ins (future)
├── wasm/                     # built .wasm output (placeholder)
├── src/
│   ├── main.tsx
│   ├── core/                 # bootstrap, providers, router
│   │   ├── app.tsx
│   │   ├── providers.tsx
│   │   └── routes.tsx
│   ├── modules/
│   │   ├── map/              # MapCanvas, controls, FPS
│   │   ├── layer/            # LayerPanel, tree DnD
│   │   ├── project/          # gallery, create/open/save
│   │   ├── layout/           # dock shell, toolbar, status bar
│   │   ├── settings/         # app + project settings UI
│   │   └── notifications/    # toast, task queue
│   ├── plugins/
│   │   └── hello-survey/     # reference plugin (SC-006)
│   ├── shared/
│   │   ├── hooks/
│   │   ├── components/
│   │   └── utils/
│   ├── i18n/locales/         # vi.json, en.json
│   ├── assets/
│   └── workers/              # vite worker entry re-exports
└── tests/

packages/survey-core/
├── src/
│   ├── store/                # app + project zustand slices
│   ├── commands/             # CommandBus + built-in commands
│   ├── events/               # EventBus + event map types
│   ├── project/              # ProjectRepository (localStorage)
│   ├── logging/
│   ├── interfaces/           # future engine stubs (FR-035)
│   └── types/

packages/survey-ui/
├── src/
│   ├── components/           # Button, Panel, Dock, Dialog, Toast, ...
│   ├── tokens.css            # CSS variables
│   └── index.ts

packages/survey-map/
├── src/
│   ├── map-controller.ts
│   ├── controls/             # compass, fps
│   └── deck-bridge.ts        # 3D stub

packages/survey-workers/
├── src/
│   ├── worker-manager.ts
│   └── workers/              # coordinate, duckdb, cad, lidar, raster stubs

packages/survey-wasm/
├── src/
│   ├── loader.ts
│   ├── bridge.ts
│   └── stubs/

packages/survey-plugins/
├── src/
│   ├── plugin-registry.ts
│   └── types.ts

tests/survey/                 # root-level contract tests (optional path)
e2e/survey/                   # Playwright smoke tests
```

**Structure Decision**: Hybrid monorepo layout — **framework code** in `packages/survey-*` (testable, reusable), **feature UI** in `apps/geolibre-survey/src/modules/*` per stakeholder feature-based architecture. This mirrors GeoLibre's `packages/` + `apps/` split while keeping domain modules colocated in the app.

## Phase 0 — Research

Completed → [research.md](./research.md)

Key decisions:
- New app parallel to geolibre-desktop (not in-place refactor)
- npm workspaces Phase 1 (pnpm deferred)
- Zustand + TanStack Query split
- react-resizable-panels + dnd-kit for dock layout
- WorkerManager with postMessage protocol
- New @survey/ui (not @geolibre/ui)

## Phase 1 — Design & Contracts

Completed artifacts:
- [data-model.md](./data-model.md)
- [contracts/](./contracts/)
- [quickstart.md](./quickstart.md)

### Implementation phases (for `/speckit.tasks`)

| Phase | Deliverable | Depends on |
|-------|-------------|------------|
| **A** | Scaffold packages + app, Vite, Tailwind, Router | — |
| **B** | `@survey/core` stores, events, commands, project repo | A |
| **C** | `@survey/ui` component library + theme tokens | A |
| **D** | Layout shell (dock, toolbar, status, property panel) | B, C |
| **E** | `@survey/map` + map module | B, D |
| **F** | Layer module (tree UI, DnD, commands) | B, C, D |
| **G** | Project module (gallery, CRUD, persistence) | B, F |
| **H** | Workers + notifications + task queue | B |
| **I** | Plugins + hello-survey reference | B, C, D |
| **J** | WASM stubs + future interfaces | B |
| **K** | Settings, logging, i18n | B, C |
| **L** | Tests + e2e smoke | All |

### Architecture diagram

```mermaid
flowchart TB
  subgraph App["apps/geolibre-survey"]
    Router --> Layout
    Layout --> MapModule
    Layout --> LayerModule
    Layout --> ProjectModule
    Plugins --> PluginRegistry
  end

  subgraph Packages["packages/survey-*"]
    Core["survey-core\n(store, commands, events)"]
    UI["survey-ui"]
    Map["survey-map"]
    Workers["survey-workers"]
    Wasm["survey-wasm"]
    Plugs["survey-plugins"]
  end

  MapModule --> Map
  LayerModule --> Core
  ProjectModule --> Core
  Layout --> UI
  PluginRegistry --> Plugs
  Core --> Workers
  Core --> Wasm
  Commands["CommandBus"] --> Core
  Events["EventBus"] --> Core
```

### Data flow (layer mutation)

```mermaid
sequenceDiagram
  participant UI as LayerPanel
  participant CMD as CommandBus
  participant Store as ProjectStore
  participant Bus as EventBus

  UI->>CMD: execute(layer.rename)
  CMD->>Store: apply mutation
  CMD->>Bus: publish layer.updated
  Bus-->>UI: refresh property panel
  Note over CMD: push undo snapshot
```

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 5 new packages + 1 app | Independent module development (FR-034) | Single `src/` folder cannot enforce boundaries at scale |
| Dual store (app + project) | Separate persistence scopes | Single store mixes global settings with project save payload |
| Command + Event buses | Undo/redo + decoupled modules (FR-025–027) | Direct store mutations block plugin audit trail |

## Risk register

| Risk | Mitigation |
|------|------------|
| Dock layout complexity | Use react-resizable-panels; persist minimal state |
| localStorage quota | Clear error UX; small Phase 1 payloads |
| Divergence from geolibre-desktop | Reuse basemap URLs/patterns only; no store coupling |
| pnpm expectation | Document npm Phase 1 in quickstart; migration task later |

## Next command

Run **`/speckit.tasks`** to generate dependency-ordered `tasks.md` from this plan.
