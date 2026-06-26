# Contract: Export Engine

**Package**: `@survey/export`

## ExportEngine

```typescript
interface ExportEngine {
  startExport(input: ExportWizardState): Promise<string>; // returns jobId
  cancelExport(jobId: string): void;
  getFormats(): ExportFormatDescriptor[];
}

interface ExportWizardState {
  format: ExportFormat;
  scope: "layer" | "selection" | "query";
  layerId: string;
  querySql?: string;           // when scope=query
  targetCrs?: string;
  includeGeometry: boolean;
  attributeColumns?: string[];
  fileName: string;
}

interface ExportFormatDescriptor {
  id: ExportFormat;
  label: string;
  implemented: boolean;          // false for shapefile/dxf/dwg stubs
  extensions: string[];
}
```

## Writers

| Format | Writer | Implemented |
|--------|--------|-------------|
| geojson | `GeoJsonWriter` | Phase 3 |
| csv | `CsvWriter` | Phase 3 |
| excel | `ExcelWriter` | Phase 3 |
| kml | `KmlWriter` | Phase 3 |
| gpx | `GpxWriter` | Phase 3 |
| shapefile | `ShapefileWriter` | stub |
| dxf | `DxfWriter` | stub |
| dwg | `DwgWriter` | stub |

## Events

- `export.started` `{ jobId, format }`
- `export.progress` `{ jobId, percent }`
- `export.completed` `{ jobId, fileName, blob }`
- `export.failed` `{ jobId, message }`

## Download

Completed export triggers browser download via `URL.createObjectURL` on main thread (worker posts `ArrayBuffer`).
