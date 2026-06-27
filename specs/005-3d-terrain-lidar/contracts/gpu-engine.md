# Contract: GPU Resource Manager

**Package**: `@survey/gpu`

## GpuResourceManager

```typescript
interface GpuResourceManager {
  allocateBuffer(sizeBytes: number, owner: string): GpuResourceHandle;
  allocateTexture(desc: TextureDesc, owner: string): GpuResourceHandle;
  release(handleId: string): void;
  evict(targetBytes: number): number;
  getStats(): GpuStats;
}

interface FpsMonitor {
  start(): void;
  stop(): void;
  getFps(): number;
  onLowFps(callback: (fps: number) => void): void;
}
```

## WebGpuBackend (Phase 6 prep)

```typescript
interface WebGpuBackend extends GpuResourceManager {
  readonly status: "stub" | "ready";
  ping(): Promise<{ status: string; backend: "webgpu" | "webgl2" }>;
}
```

## FR mapping

FR-031–FR-033, SC-009
