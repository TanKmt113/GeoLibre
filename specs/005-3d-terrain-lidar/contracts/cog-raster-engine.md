# Contract: COG & Raster Analysis Engine

**Package**: `@survey/raster` | **Worker**: `raster.worker.ts`

## RasterEngine (replaces RasterServiceStub)

```typescript
interface RasterEngine {
  readonly status: "ready";
  open(uri: string | File): Promise<COGSource>;
  readTile(sourceId: string, z: number, x: number, y: number): Promise<ArrayBuffer>;
  getStatistics(sourceId: string, band: number): Promise<BandStatistics>;
  getHistogram(sourceId: string, band: number, bins?: number): Promise<Histogram>;
  close(sourceId: string): void;
}
```

## RasterAnalysisEngine

```typescript
interface RasterAnalysisEngine {
  applyRecipe(recipe: RasterAnalysisRecipe): Promise<string>; // outputLayerId
  evaluateExpression(sourceLayerId: string, expression: string): Promise<string>;
  setDisplayParams(layerId: string, params: DisplayParams): void;
}

interface DisplayParams {
  contrast?: number;
  brightness?: number;
  gamma?: number;
  stretch?: StretchParams;
  colormap?: string;
  transparency?: number;
}
```

## Security

- Raster calculator expressions parsed via sandboxed AST — **no `eval()`**

## FR mapping

FR-020–FR-023, SC-002, SC-004
