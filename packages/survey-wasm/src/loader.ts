export type WasmModuleId = "proj" | "geometry" | "cogo" | "coordinate";

export interface WasmModuleHandle {
  id: WasmModuleId;
  call<TIn, TOut>(fn: string, input: TIn): Promise<TOut>;
  dispose(): void;
}

class StubWasmModule implements WasmModuleHandle {
  constructor(public id: WasmModuleId) {}

  async call<TIn, TOut>(fn: string, _input: TIn): Promise<TOut> {
    if (fn === "ping") {
      return { status: "stub" } as TOut;
    }
    throw new Error(`WASM module "${this.id}" not implemented in Phase 1`);
  }

  dispose(): void {}
}

export class WasmLoader {
  private loaded = new Map<WasmModuleId, WasmModuleHandle>();

  async load(moduleId: WasmModuleId): Promise<WasmModuleHandle> {
    let handle = this.loaded.get(moduleId);
    if (!handle) {
      handle = new StubWasmModule(moduleId);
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

  async ping(moduleId: WasmModuleId = "proj"): Promise<{ status: string }> {
    const m = await this.loader.load(moduleId);
    return m.call("ping", {});
  }
}
