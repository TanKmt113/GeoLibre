# Contract: WASM Bridge

**Package**: `@survey/wasm`  
**Version**: 1.0.0 (Phase 1)

## Overview

Integration boundary for future Rust WASM modules (PROJ, geometry, COGO). Phase 1 ships loader + no-op stubs.

## WasmLoader

```typescript
interface WasmLoader {
  load(moduleId: WasmModuleId): Promise<WasmModuleHandle>;
  isLoaded(moduleId: WasmModuleId): boolean;
  unload(moduleId: WasmModuleId): void;
}
```

## WasmModuleId (reserved)

`proj` | `geometry` | `cogo` | `coordinate`

## WasmModuleHandle

```typescript
interface WasmModuleHandle {
  id: WasmModuleId;
  call<TIn, TOut>(fn: string, input: TIn): Promise<TOut>;
  dispose(): void;
}
```

## Phase 1 stub behavior

- `load()` resolves immediately with `StubWasmModule`
- `call()` returns `Promise.reject(new NotImplementedError(...))` OR no-op for health-check fn `ping` → `{ status: "stub" }`

## Bridge pattern

```typescript
// packages/survey-wasm/src/bridge.ts
class WasmBridge {
  constructor(private loader: WasmLoader) {}
  async projTransform(_args: ProjArgs): Promise<ProjResult> {
    const m = await this.loader.load("proj");
    return m.call("transform", _args);
  }
}
```

## File layout

```text
packages/survey-wasm/
  src/
    loader.ts
    bridge.ts
    stubs/
    types.ts
apps/geolibre-survey/wasm/     # future .wasm artifacts (gitignored build output)
```

## Vite configuration (future)

- `vite-plugin-wasm`
- `vite-plugin-top-level-await`
- COOP/COEP headers for threaded WASM (document in quickstart when enabled)

## Interface alignment

`WasmBridge` methods mirror `@survey/core/interfaces/` engine interfaces so modules depend on TypeScript interfaces, not WASM internals.
