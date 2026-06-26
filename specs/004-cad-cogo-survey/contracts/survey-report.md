# Contract: Survey Report Engine

**Package**: `@survey/reports` | **Worker**: optional for large datasets

## ReportEngine

```typescript
type ReportType =
  | "coordinate" | "bearing" | "area"
  | "traverse" | "parcel" | "consolidated";

interface ReportEngine {
  generate(request: ReportRequest): Promise<ReportArtifact>;
  listTemplates(): ReportTemplateInfo[];
}

interface ReportRequest {
  type: ReportType;
  format: "pdf" | "xlsx" | "csv";
  layerIds?: string[];
  cogoJobId?: string;
  options?: ReportOptions;
}

interface ReportArtifact {
  id: string;
  blob: Blob;
  filename: string;
  rowCount: number;
}
```

## Data sources

| Report | Primary source |
|--------|----------------|
| Coordinate | DuckDB attribute table + FeatureStore |
| Bearing | GeometryEngine bearing between vertices |
| Area | GeometryEngine area on polygons |
| Traverse | CogoJob result |
| Parcel | Layer attributes + geometry metrics |
| Consolidated | Multi-section merge |

## Plugin extension

```typescript
interface ReportTemplatePlugin {
  id: string;
  label: string;
  render(request: ReportRequest, data: ReportData): Promise<Blob>;
}
```

Register via `@survey/plugins` manifest `reportTemplates[]`.

## Task queue

Large reports (&gt;10k rows) enqueue via existing `processingJobSummaries` with `jobType: "report"`.

## Consistency

Report coordinates MUST match map display CRS formatting (`ProjectSettings.crsDisplay`).

## Events

- `report.generation.started` `{ reportId, type }`
- `report.generation.completed` `{ reportId, format }`
