import { WasmBridge, WasmLoader } from "./loader.js";

export { WasmBridge, WasmLoader };
export type { WasmModuleId, EngineBackend, WasmModuleHandle } from "./loader.js";

/** Shared WASM bridge singleton for app wiring. */
export const wasmLoader = new WasmLoader();
export const wasmBridge = new WasmBridge(wasmLoader);
