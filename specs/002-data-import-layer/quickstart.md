# Quickstart: Data Import & Layer Engine (Phase 2)

**Branch**: `002-data-import-layer` | **App**: `apps/geolibre-survey`

## Prerequisites

- Phase 1 complete on branch `002-data-import-layer`
- Node.js **22+**, npm workspaces
- `npm install` at repo root (pulls new deps: `papaparse`, `xlsx`, `topojson-client`, `@tmcw/togeojson`, `@turf/bbox`, `@tanstack/react-virtual`)

## Dev server

```bash
npm run dev:survey
# → http://localhost:5174
```

## Try import flows

1. Open or create a project at `/`
2. Drag files from `sample-data/survey/` onto the map canvas
3. Review import preview → confirm
4. Open attribute table from layer context menu
5. Click features on map → popup; Shift+click multi-select; box-select tool on toolbar

## Sample data

```text
sample-data/survey/
├── points.geojson
├── lines.geojson
├── polygons.geojson
├── stations.csv
├── stations-ansi.csv
├── coordinates.xlsx
├── track.gpx
├── boundary.kml
├── regions.topojson
└── invalid/
    ├── empty.geojson
    ├── corrupt.json
    └── bad-encoding.csv
```

## Package overview (Phase 2 additions)

| Package | Phase 2 responsibility |
|---------|------------------------|
| `@survey/import` | ImportManager, registry, pipeline, geo utils, styles |
| `@survey/core` | ImportStore, FeatureStore, SelectionStore, schema 1.1.0 |
| `@survey/map` | LayerSyncController, interaction, popup bridge |
| `@survey/workers` | Import worker protocol, `registerImportWorker` |
| `@survey/plugins` | `registerImporter()` |
| `apps/geolibre-survey` | Import UI, attribute table, drag-drop, popups |

## Tests

```bash
# Unit — import engine, geo utils, style resolver
npm run test:survey

# Single file
node --import tsx --test tests/survey/import/import-manager.test.ts

# E2E import smoke
npm run test:e2e:survey
# or targeted:
npx playwright test e2e/survey/import.spec.ts -c playwright.survey.config.ts
```

## Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_IMPORT_MAX_FULL_READ_MB` | `8` | Max file size for single-buffer read |
| `VITE_IMPORT_CHUNK_SIZE` | `5000` | Features per chunk |
| `VITE_SURVEY_LOG_LEVEL` | `warn` | Log verbosity |

## Plugin importer example

See `apps/geolibre-survey/src/plugins/hello-import/` and contract `contracts/importer-plugin.md`.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Import preview blank | Check worker console in DevTools → Sources → Workers |
| CSV wrong characters | Switch encoding UTF-8 ↔ ANSI in preview |
| Map white screen after import | Ensure LayerSyncController mounted; check React error overlay |
| E2E stale build | `CI=1 npm run test:e2e:survey` or kill port 4174 |
