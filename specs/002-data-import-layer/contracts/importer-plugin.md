# Contract: Importer Plugin API (extends Plugin API)

**Package**: `@survey/plugins`  
**Version**: 1.1.0 (Phase 2)  
**Extends**: `specs/001-webgis-foundation/contracts/plugin-api.md`

## New registration method

```typescript
interface PluginContext {
  // ... existing methods
  registerImporter(importer: ImporterRegistration): () => void;
}
```

## ImporterRegistration

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | yes | Unique kebab-case, e.g. `my-format` |
| `label` | `string` | yes | Display name |
| `extensions` | `string[]` | yes | e.g. `[".hgt"]` |
| `mimeTypes` | `string[]` | no | |
| `workerUrl` | `string` | yes* | Vite worker URL |
| `supported` | `boolean` | yes | `false` = UI placeholder only |
| `priority` | `number` | no | Default 0 |

\*Not required when `supported: false`

## Worker requirements

Plugin-provided workers MUST implement `import-worker-protocol.md` message shapes. Worker runs in plugin's bundle path (`public/plugins/<id>/` or npm package).

## Built-in importers

Registered in `@survey/import/builtins.ts` at app bootstrap before plugin load:

| id | extensions |
|----|------------|
| `geojson` | `.geojson`, `.json` |
| `topojson` | `.topojson`, `.json` |
| `kml` | `.kml` |
| `gpx` | `.gpx` |
| `csv` | `.csv` |
| `excel` | `.xlsx` |
| `shapefile` | `.shp` (supported: false) |
| `filegdb` | `.gdb` (supported: false) |
| `geopackage` | `.gpkg` (supported: false) |

## Reference plugin

`apps/geolibre-survey/src/plugins/hello-import/` registers mock importer for contract test (SC-007).

## Lifecycle

1. `PluginRegistry.activate` → `registerImporter`
2. `ImporterRegistry` merges plugin + builtin list
3. `ImportManager` uses merged registry for `FileDetector`

Deactivation removes importer from registry and unregisters worker URL.
