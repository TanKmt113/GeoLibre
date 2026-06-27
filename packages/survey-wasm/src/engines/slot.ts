export interface EngineSlotPing {
  status: "stub" | "ready";
  backend: "js" | "wasm";
  module: string;
}

export function createWasmEngineSlot(module: string) {
  return {
    module,
    async ping(): Promise<EngineSlotPing> {
      return { status: "stub", backend: "js", module };
    },
  };
}
