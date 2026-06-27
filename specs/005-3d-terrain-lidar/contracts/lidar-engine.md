# Contract: LiDAR Engine & Point Cloud Renderer

**Package**: `@survey/lidar` | **Worker**: `lidar.worker.ts`

## LidarEngine

```typescript
interface LidarEngine {
  probe(source: string | File): Promise<LidarProbeResult>;
  open(request: OpenPointCloudRequest): Promise<PointCloudDataset>;
  getStatistics(datasetId: string): Promise<PointCloudStatistics>;
  cancel(datasetId: string): void;
}

interface OpenPointCloudRequest {
  sourceUri: string;
  format?: "las" | "laz" | "copc" | "ept";
  layerId: string;
  crs?: string;
  onProgress?: (pct: number) => void;
}
```

## PointCloudRenderer (main thread + deck)

```typescript
interface PointCloudRenderer {
  attach(dataset: PointCloudDataset, overlay: DeckOverlayController): void;
  setColorMode(mode: PointColorMode): void;
  setPointSize(px: number): void;
  setEdlEnabled(enabled: boolean): void;
  setClippingBox(box: BBox3D | null): void;
  pick(screenX: number, screenY: number): Promise<PointPickResult | null>;
}
```

## Worker messages

- `lidar-parse-chunk` → `lidar-batch-ready` (PointCloudBatch)
- `lidar-build-octree` → `lidar-octree-ready`

## FR mapping

FR-008–FR-015, SC-003, SC-007
