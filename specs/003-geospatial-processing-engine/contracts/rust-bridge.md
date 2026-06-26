# Contract: Rust / WASM Bridge

**Package**: `@survey/wasm`

## WasmModuleId

```typescript
type WasmModuleId = "coordinate" | "geometry" | "cogo" | "topology" | "proj";
```

## WasmModuleHandle

```typescript
interface WasmModuleHandle {
  id: WasmModuleId;
  call<TIn, TOut>(fn: string, input: TIn): Promise<TOut>;
  dispose(): void;
}
```

## WasmLoader

```typescript
interface WasmLoader {
  load(moduleId: WasmModuleId): Promise<WasmModuleHandle>;
  isLoaded(moduleId: WasmModuleId): boolean;
  unload(moduleId: WasmModuleId): void;
}
```

## Engine adapters

Each domain engine selects backend via factory:

```typescript
interface EngineBackend<T> {
  readonly id: "js" | "wasm";
  isAvailable(): Promise<boolean>;
  create(): Promise<T>;
}
```

| Interface | JS default | WASM target |
|-----------|------------|-------------|
| `ProjectionProvider` | Proj4Transformer | `proj-wasm` |
| `GeometryEngine` | TurfGeometryEngine | `geometry-wasm` |
| `CoordinateEngine` | CoordsEngineJs | CoordsEngineWasm |
| `TopologyEngine` | stub | Phase 4 |
| `CogoEngine` | stub | Phase 4 |

## UI rule

**No UI component imports WASM directly.** Only `@survey/coords`, `@survey/geometry`, `@survey/wasm` internals load modules.

## Ping / health

```typescript
WasmBridge.ping(moduleId): Promise<{ status: "stub" | "ready"; version?: string }>
```

Used by developer Worker Monitor panel.
