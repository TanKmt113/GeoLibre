import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ImporterRegistry } from "@survey/import";

describe("ImporterRegistry", () => {
  it("unregister via returned function", () => {
    const registry = new ImporterRegistry();
    const unsub = registry.register({
      id: "x",
      label: "X",
      extensions: [".x"],
      supported: true,
    });
    assert.equal(registry.list().length, 1);
    unsub();
    assert.equal(registry.list().length, 0);
  });
});
