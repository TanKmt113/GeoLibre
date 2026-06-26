# Quickstart: WebGIS Foundation (Phase 1)

**Branch**: `001-webgis-foundation` | **App**: `apps/geolibre-survey` (to be scaffolded)

## Prerequisites

- Node.js **22+**
- npm (monorepo package manager for Phase 1)
- Git on branch `001-webgis-foundation`

## Workspace setup (after implementation scaffold)

```bash
# From repository root
npm install

# Start surveying GIS dev server (once app exists)
npm run dev -w geolibre-survey
# → http://localhost:5174 (default vite port for geolibre-survey)
```

## Package overview

| Package | Purpose |
|---------|---------|
| `apps/geolibre-survey` | Shell app, feature modules, routing |
| `@survey/core` | Stores, commands, events, project persistence |
| `@survey/ui` | Tailwind UI primitives |
| `@survey/map` | MapLibre integration |
| `@survey/workers` | Worker manager + stubs |
| `@survey/wasm` | WASM loader stubs |
| `@survey/plugins` | Plugin registry API |

## Development workflow

1. **Create/open project** — Project gallery at `/`
2. **Workspace** — `/workspace/:projectId` with dock layout
3. **Layer panel** — Add placeholder layers; drag to reorder
4. **Undo/redo** — Toolbar or Ctrl+Z / Ctrl+Shift+Z
5. **Settings** — Theme, language (vi/en), FPS overlay
6. **Stub worker** — Dev menu → "Run stub raster job" (validates task queue)

## Running tests

```bash
# Unit tests (survey packages)
npm run test:survey          # added with implementation

# Or single file
node --import tsx --test tests/survey/command-bus.test.ts

# E2E smoke (after Playwright scaffold)
npx playwright test e2e/survey/
```

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_SURVEY_LOG_LEVEL` | `warn` | Override log verbosity in dev |
| `VITE_SURVEY_DEFAULT_LANG` | `vi` | Default UI language |

## localStorage keys

- `geolibre-survey:v1:settings` — global app settings
- `geolibre-survey:v1:projects:index` — project list
- `geolibre-survey:v1:project:{id}` — project blob

Clear survey data in DevTools → Application → Local Storage.

## Reference plugin

Location: `apps/geolibre-survey/src/plugins/hello-survey/`

Validates SC-006: registers toolbar button + sidebar without core edits.

## Contracts

See [contracts/](./contracts/) for plugin, command, event, worker, and WASM APIs.

## Related docs

- [spec.md](./spec.md) — requirements
- [plan.md](./plan.md) — architecture
- [data-model.md](./data-model.md) — entities
- [research.md](./research.md) — technology decisions

## CI integration (planned)

Add to root `package.json`:

```json
"dev:survey": "npm run dev -w geolibre-survey",
"build:survey": "npm run build -w geolibre-survey",
"test:survey": "node --import tsx --test tests/survey/*.test.ts"
```

Extend `npm run ci` after Phase 1 implementation lands.

```bash
npm run test:e2e:survey   # Playwright against built geolibre-survey (port 4174)
```

Survey e2e is included in `npm run ci` alongside `build:survey` and `test:survey`.

## pnpm note

Stakeholder spec mentions pnpm; Phase 1 uses **npm workspaces** for CI compatibility. See [research.md](./research.md) R2 for migration path.
