# Contract: 3D & Raster Export

**Package**: `@survey/export` (extend)

## Export3DEngine

```typescript
interface Export3DEngine {
  exportViewport(format: "png" | "jpeg", options?: ViewportExportOptions): Promise<Blob>;
  exportGeoTiff(layerId: string, options?: GeoTiffExportOptions): Promise<Blob>;
  exportProfile(measurementId: string, format: "pdf" | "csv"): Promise<Blob>;
  exportCrossSection(measurementId: string, format: "pdf" | "csv"): Promise<Blob>;
  exportSceneReport(options: SceneReportOptions): Promise<Blob>;
}

interface LasExportStub {
  readonly status: "stub";
  export(request: LasExportRequest): Promise<never>; // throws with Phase 6 message
}
```

## FR mapping

FR-037–FR-038, SC-008
