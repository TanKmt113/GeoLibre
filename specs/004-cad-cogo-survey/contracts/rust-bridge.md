# Contract: Rust / WASM Bridge (Phase 4 extension)

**Package**: `@survey/wasm`  
**Extends**: `specs/003-geospatial-processing-engine/contracts/rust-bridge.md`

## WasmModuleId (extended)

```typescript
type WasmModuleId =
  | "coordinate"
  | "geometry"
  | "cogo"
  | "topology"
  | "proj"
  | "cad";              // Phase 4: DXF entity ops (optional future)
```

## Engine backend matrix (Phase 4)

| Interface | JS default (Phase 4) | WASM target |
|-----------|----------------------|-------------|
| `ProjectionProvider` | Proj4Transformer | `proj-wasm` |
| `GeometryEngine` | TurfGeometryEngine | `geometry-wasm` |
| `CoordinateEngine` | CoordsEngineJs | CoordsEngineWasm |
| `CogoEngine` | **CogoEngineJs** (`@survey/cogo`) | `cogo-wasm` |
| `TopologyEngine` | **TopologyEngineJs** (`@survey/topology` / JSTS) | `topology-wasm` |
| `CadEngine` | **CadEngineJs** (`@survey/cad`) | `cad-wasm` (optional) |
| `SnapEngine` | SnapEngineJs (main thread) | N/A — latency sensitive |

## Factory pattern

```typescript
interface EngineBackend<T> {
  readonly id: "js" | "wasm";
  isAvailable(): Promise<boolean>;
  create(): Promise<T>;
}

// Example: packages/survey-cogo/src/cogo-engine-factory.ts
function createCogoEngine(): Promise<CogoEngine> {
  return cogoBackendWasm.isAvailable()
    ? cogoBackendWasm.create()
    : cogoBackendJs.create();
}
```

## Ping / health (updated)

```typescript
WasmBridge.ping(moduleId): Promise<{
  status: "stub" | "ready" | "js-fallback";
  version?: string;
  backend: "js" | "wasm";
}>
```

Phase 4 expected pings:

| Module | Expected status |
|--------|-----------------|
| `cogo` | `js-fallback` |
| `topology` | `js-fallback` |
| `cad` | `js-fallback` |
| `coordinate`, `geometry`, `proj` | unchanged from Phase 3 |

## UI rule (unchanged)

**No UI component imports WASM directly.** Engines select backend via factory; Worker Monitor shows ping status.

## FR-180 compliance

All six engine families expose swappable bridge contracts without UI rewrites.
