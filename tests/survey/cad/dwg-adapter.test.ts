import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DwgAdapterError,
  DwgAdapterRegistry,
  createDefaultDwgRegistry,
  stubDwgAdapter,
  testDwgAdapter,
} from "../../../packages/survey-cad/src/index.ts";

describe("DwgAdapterRegistry", () => {
  it("lists libredwg, stub and test adapters", () => {
    const registry = createDefaultDwgRegistry();
    const ids = registry.list().map((a) => a.id);
    assert.deepEqual(ids.sort(), ["libredwg", "stub", "test"]);
    assert.equal(registry.getDefault()?.id, "libredwg");
  });

  it("stub adapter throws DWG_ADAPTER_NOT_CONFIGURED", async () => {
    await assert.rejects(
      () => stubDwgAdapter.import(new ArrayBuffer(0), {}),
      (e: unknown) => {
        assert.ok(e instanceof DwgAdapterError);
        assert.equal(e.code, "DWG_ADAPTER_NOT_CONFIGURED");
        return true;
      },
    );
  });

  it("test adapter returns fixture features", async () => {
    const result = await testDwgAdapter.import(new ArrayBuffer(8), {});
    assert.equal(result.features.length, 1);
    assert.equal(result.layers[0]?.name, "TEST");
  });

  it("register and resolve custom adapter", () => {
    const registry = new DwgAdapterRegistry();
    registry.register(stubDwgAdapter, { default: true });
    assert.equal(registry.get("stub")?.label, stubDwgAdapter.label);
  });
});
