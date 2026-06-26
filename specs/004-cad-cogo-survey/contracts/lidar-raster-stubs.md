# Contract: LiDAR & Raster Stubs (Phase 5 prep)

**Package**: `@survey/core/interfaces/stubs.ts`

## PointCloudLayerStub

```typescript
interface PointCloudLayerStub {
  readonly status: "stub";
  readonly supportedFormats: ("las" | "laz" | "ept" | "copc")[];
  ping(): Promise<StubPingResult>;
  // Phase 5: load(), getBounds(), renderDeckLayer()
}

interface StubPingResult {
  status: "stub";
  message: string;
  plannedPhase: 5;
}
```

## RasterServiceStub

```typescript
interface RasterServiceStub {
  readonly status: "stub";
  readonly supportedFormats: ("cog" | "geotiff")[];
  ping(): Promise<StubPingResult>;
  // Phase 5: open(), readTile(), getStatistics()
}
```

## TerrainMeshStub / BimStub

```typescript
interface TerrainMeshStub {
  readonly status: "stub";
  ping(): Promise<StubPingResult>;
}

interface BimStub {
  readonly status: "stub";
  readonly supportedFormats: ("ifc")[];
  ping(): Promise<StubPingResult>;
}
```

## UI behavior (Phase 4)

- Add Data menu shows LiDAR/COG entries **disabled** or with "Coming in Phase 5" badge
- DevTools panel may call `ping()` to verify stub registration
- **No** deck.gl point cloud, **no** COG tile reader, **no** workers

## Plugin registration (future)

```typescript
plugins.registerPointCloudLoader(id, loader)  // throws in Phase 4
plugins.registerRasterService(id, service)    // throws in Phase 4
```

## FR mapping

- FR-160: Point cloud interfaces defined
- FR-170: Raster service interfaces defined
- FR-210: No production implementation
