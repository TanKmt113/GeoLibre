import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WasmBridge, WasmLoader } from "../../../packages/survey-wasm/src/loader.ts";

describe("WasmBridge", () => {
  it("pings cogo, topology, cad, and coordinate backends", async () => {
    const bridge = new WasmBridge(new WasmLoader());
    const engines = await bridge.pingEngines();
    assert.equal(engines.cogo?.status, "stub");
    assert.equal(engines.topology?.status, "stub");
    assert.equal(engines.cad?.status, "stub");
    assert.equal(engines.coordinate?.status, "stub");
  });
});
