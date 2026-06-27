import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TileScheduler } from "../../../packages/survey-tiles/src/tile-scheduler.ts";

describe("tile scheduler", () => {
  it("prioritizes higher-priority queued tiles", () => {
    const scheduler = new TileScheduler();
    scheduler.enqueue({
      id: "a",
      layerId: "l1",
      tileKey: "0/0/0",
      priority: 1,
      status: "queued",
      cacheKey: "k-a",
    });
    scheduler.enqueue({
      id: "b",
      layerId: "l1",
      tileKey: "1/0/0",
      priority: 10,
      status: "queued",
      cacheKey: "k-b",
    });
    const batch = scheduler.drain();
    assert.equal(batch[0]?.id, "b");
    assert.equal(batch[0]?.status, "loading");
  });

  it("cancels queued tiles for a layer", () => {
    const scheduler = new TileScheduler();
    scheduler.enqueue({
      id: "x",
      layerId: "keep",
      tileKey: "0/0/0",
      priority: 1,
      status: "queued",
      cacheKey: "k-x",
    });
    scheduler.enqueue({
      id: "y",
      layerId: "drop",
      tileKey: "0/0/1",
      priority: 1,
      status: "queued",
      cacheKey: "k-y",
    });
    scheduler.cancelLayer("drop");
    const stats = scheduler.getQueueStats();
    assert.equal(stats.queued, 1);
  });
});
