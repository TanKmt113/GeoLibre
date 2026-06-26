export type WasmModuleId =
  | "proj"
  | "geometry"
  | "cogo"
  | "coordinate"
  | "duckdb";

export type EngineBackend = "js" | "wasm";

export interface WasmModuleHandle {
  id: WasmModuleId;
  backend: EngineBackend;
  call<TIn, TOut>(fn: string, input: TIn): Promise<TOut>;
  dispose(): void;
}

class StubWasmModule implements WasmModuleHandle {
  constructor(
    public id: WasmModuleId,
    public backend: EngineBackend = "js",
  ) {}

  async call<TIn, TOut>(fn: string, _input: TIn): Promise<TOut> {
    if (fn === "ping") {
      return { status: "stub", backend: this.backend } as TOut;
    }
    throw new Error(`WASM module "${this.id}" not implemented`);
  }

  dispose(): void {}
}

export class WasmLoader {
  private loaded = new Map<WasmModuleId, WasmModuleHandle>();
  private preferredBackend: EngineBackend = "js";

  setPreferredBackend(backend: EngineBackend): void {
    this.preferredBackend = backend;
  }

  async load(moduleId: WasmModuleId): Promise<WasmModuleHandle> {
    let handle = this.loaded.get(moduleId);
    if (!handle) {
      handle = new StubWasmModule(moduleId, this.preferredBackend);
      this.loaded.set(moduleId, handle);
    }
    return handle;
  }

  isLoaded(moduleId: WasmModuleId): boolean {
    return this.loaded.has(moduleId);
  }

  unload(moduleId: WasmModuleId): void {
    this.loaded.get(moduleId)?.dispose();
    this.loaded.delete(moduleId);
  }
}

export class WasmBridge {
  constructor(private loader: WasmLoader) {}

  async ping(moduleId: WasmModuleId = "proj"): Promise<{
    status: string;
    backend: EngineBackend;
  }> {
    const m = await this.loader.load(moduleId);
    return m.call("ping", {});
  }

  /** Route coordinate ops to WASM when available, else JS fallback. */
  async createEngineBackend(
    moduleId: WasmModuleId,
  ): Promise<EngineBackend> {
    const m = await this.loader.load(moduleId);
    return m.backend;
  }
}
