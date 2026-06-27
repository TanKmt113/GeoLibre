# Contract: Rust / WASM Bridge (3D modules)

**Package**: `@survey/wasm`

## Extended engine slots

```typescript
type WasmEngineId =
  | "cogo" | "topology" | "cad" | "coordinate"  // Phase 3–4
  | "lidar" | "raster" | "terrain" | "mesh" | "contour" | "volume";  // Phase 5

interface WasmEngineSlot {
  id: WasmEngineId;
  status: "typescript" | "wasm" | "stub";
  ping(): Promise<{ status: string; backend: EngineBackend }>;
}
```

## Phase 5 TypeScript-first modules

| Slot | TS package | WASM target (future) |
|------|------------|----------------------|
| `lidar` | `@survey/lidar` | LAZ decompress, octree build |
| `raster` | `@survey/raster` | Raster calc, histogram |
| `terrain` | `@survey/terrain` | Viewshed, flow accumulation |
| `mesh` | stub | TIN generation |
| `contour` | stub | Contour generation |
| `volume` | `@survey/measure3d` | Exact mesh volume |

## FR mapping

FR-036
