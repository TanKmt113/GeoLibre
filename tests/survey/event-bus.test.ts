import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createEventBus } from "@survey/core";

describe("EventBus", () => {
  it("subscribes and publishes typed events", () => {
    const bus = createEventBus();
    let received: string | null = null;
    bus.subscribe("layer.added", (e) => {
      received = e.layerId;
    });
    bus.publish("layer.added", { layerId: "abc", layerType: "vector" });
    assert.equal(received, "abc");
  });

  it("unsubscribes cleanly", () => {
    const bus = createEventBus();
    let count = 0;
    const unsub = bus.subscribe("layer.removed", () => {
      count++;
    });
    bus.publish("layer.removed", { layerId: "x" });
    unsub();
    bus.publish("layer.removed", { layerId: "y" });
    assert.equal(count, 1);
  });
});
