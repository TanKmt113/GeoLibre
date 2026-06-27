# Contract: Terrain Engine & Terrain Analysis

**Packages**: `@survey/terrain` | **Workers**: `terrain.worker.ts`, `terrain-analysis.worker.ts`

## TerrainEngine

```typescript
interface TerrainEngine {
  open(request: OpenTerrainRequest): Promise<TerrainModel>;
  sampleElevation(layerId: string, lngLat: [number, number]): Promise<number | null>;
  profile(layerId: string, line: GeoJSON.LineString, stepM: number): Promise<ProfileSample[]>;
  setDerivative(layerId: string, derivative: TerrainDerivative, options?: object): void;
  statistics(layerId: string, polygon: GeoJSON.Polygon): Promise<TerrainStats>;
}

type TerrainDerivative = "none" | "hillshade" | "slope" | "aspect" | "contour";
```

## TerrainAnalysisEngine

```typescript
interface TerrainAnalysisEngine {
  run(job: TerrainAnalysisJobRequest): Promise<{ jobId: string }>;
  cancel(jobId: string): void;
  getResult(jobId: string): TerrainAnalysisResult | null;
}

type TerrainAnalysisOp = "viewshed" | "los" | "watershed" | "flow" | "slope" | "aspect";
```

## FR mapping

FR-016–FR-019, FR-027, SC-005, SC-006
