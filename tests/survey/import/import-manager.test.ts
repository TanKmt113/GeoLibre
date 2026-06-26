import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ImportManager } from "@survey/import";
import { ImporterRegistry, createBuiltinImporters } from "@survey/import";
import { CommandBus, createEventBus, bindProjectStore, useProjectStore } from "@survey/core";

describe("ImportManager", () => {
  it("enqueueFiles skips unsupported formats", async () => {
    bindProjectStore(useProjectStore.getState());
    const bus = createEventBus();
    const events: string[] = [];
    bus.subscribe("import.failed", (e) => events.push(e.code));

    const registry = new ImporterRegistry();
    for (const imp of createBuiltinImporters({})) {
      registry.register(imp);
    }

    const manager = new ImportManager({
      registry,
      workers: {
        postImport: async () => ({ kind: "preview-result", jobId: "x", payload: { preview: {} } }),
        cancelImport: () => {},
      } as never,
      bus,
      commands: new CommandBus({ bus, applyMutation: (fn) => fn() }),
    });

    const file = new File(["data"], "test.xyz");
    await manager.enqueueFiles([file]);
    assert.equal(events[0], "UNSUPPORTED_FORMAT");
  });
});
