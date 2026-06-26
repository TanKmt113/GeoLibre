# Contract: CAD Engine

**Package**: `@survey/cad` | **Worker**: `cad.worker.ts`

## CadEngine

```typescript
interface CadEngine {
  importDxf(file: ArrayBuffer, options: DxfImportOptions): Promise<CadImportResult>;
  exportDxf(request: DxfExportRequest): Promise<ArrayBuffer>;
  probeDxf(file: ArrayBuffer): Promise<DxfProbeResult>;
}

interface DxfImportOptions {
  crs?: string;                    // default project CRS
  layerFilter?: string[];          // optional subset
  expandBlocks?: boolean;          // default true
  encoding?: "utf-8" | "auto";
  onProgress?: (p: ImportProgress) => void;
  signal?: AbortSignal;
}

interface CadImportResult {
  layers: ImportedCadLayer[];
  features: GeoFeature[];
  warnings: ImportWarning[];
  metadata: { version: string; entityCount: number; unit: string };
}

interface DxfExportRequest {
  layerIds: string[];
  crs: string;
  scope?: ExportScope;             // from @survey/export
  includeBlocks?: boolean;
  metricUnits?: boolean;           // default true
}
```

## Worker protocol

```typescript
// Main → cad.worker
type CadWorkerRequest =
  | { type: "import-dxf"; jobId: string; buffer: ArrayBuffer; options: DxfImportOptions }
  | { type: "export-dxf"; jobId: string; request: DxfExportRequest }
  | { type: "probe-dxf"; buffer: ArrayBuffer };

// cad.worker → Main (streaming)
type CadWorkerResponse =
  | { type: "progress"; jobId: string; percent: number; entityCount: number }
  | { type: "batch"; jobId: string; features: GeoFeature[]; layers: ImportedCadLayer[] }
  | { type: "complete"; jobId: string; result: CadImportResult | ArrayBuffer }
  | { type: "error"; jobId: string; code: string; message: string };
```

## Events

- `cad.import.started` `{ jobId, filename }`
- `cad.import.progress` `{ jobId, percent }`
- `cad.import.completed` `{ jobId, layerCount, entityCount }`
- `cad.export.completed` `{ jobId, byteLength }`

## Implementation

- Parser: `dxf-parser` in worker with 2,000-entity batches
- Writer: `@survey/cad/dxf/writer.ts`
- Map sync via existing `addGeoJsonLayer` / layer store
