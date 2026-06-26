# Contract: Shapefile Import

**Extends**: `specs/002-data-import-layer/contracts/import-worker-protocol.md`

## Importer registration

```typescript
{
  id: "shapefile",
  label: "Shapefile",
  extensions: [".shp", ".zip"],
  mimeTypes: ["application/zip", "application/x-shapefile"],
  workerUrl: IMPORT_WORKER_URLS.shapefile,
  supported: true,
  priority: 6,
}
```

## Input acceptance

| Input | Handling |
|-------|----------|
| `.shp` + optional `.shx`, `.dbf`, `.prj` via multi-file picker | Read all sidecars |
| `.zip` containing shapefile set | Extract in worker |
| Missing `.shx` | Error: corrupt |
| Missing `.dbf` | Warning; geometry-only layer |
| Missing `.prj` | Preview OK; `requiresWizard: true` on confirm |

## Worker stages

1. `detect` — verify magic bytes, record counts
2. `preview` — feature count, geometry type, bounds, sample features, PRJ parse
3. `parse` — full GeoJSON features + attributes
4. `cancel` — abort mid-parse

## PRJ handling

- Parse WKT → `ProjectionRegistry.lookupFromWkt`
- On success: `crs: { epsg, assumed: false }`
- On failure/missing: `crs: null`, wizard required

## Post-import

1. `LayerBuilder.fromGeoJSON`
2. `DatabaseManager.registerTable` from attributes + geometry
3. `SpatialIndex.build`

## Error codes

| Code | Meaning |
|------|---------|
| `MISSING_SHX` | Required index file absent |
| `MISSING_DBF` | Attributes unavailable |
| `UNSUPPORTED_GEOMETRY` | Z/M types not supported Phase 3 |
| `CORRUPT_FILE` | Parser failure |
| `EMPTY_FILE` | Zero features |

## Plugin extension

Plugins may register `shapefile` variant importers via `registerImporter()` with higher `priority` for custom sidecar handling.
