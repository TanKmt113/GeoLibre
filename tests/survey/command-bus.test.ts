import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bindProjectStore,
  CommandBus,
  createAddLayerCommand,
  createDefaultLayer,
  createEventBus,
  useProjectStore,
} from "@survey/core";

describe("CommandBus", () => {
  it("undo/redo layer mutations", async () => {
    useProjectStore.getState().clearProject();
    bindProjectStore(useProjectStore.getState());
    const bus = createEventBus();
    const commands = new CommandBus({ bus, applyMutation: (fn) => fn() });
    const layer = createDefaultLayer("vector", "test", 0);

    await commands.execute(createAddLayerCommand(layer));
    assert.equal(useProjectStore.getState().layers.length, 1);

    await commands.undo();
    assert.equal(useProjectStore.getState().layers.length, 0);

    await commands.redo();
    assert.equal(useProjectStore.getState().layers.length, 1);
  });
});
