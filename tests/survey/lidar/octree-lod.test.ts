import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildOctree } from "../../../packages/survey-lidar/src/octree/octree-builder.ts";
import { selectLodNodes } from "../../../packages/survey-lidar/src/octree/lod-selector.ts";

describe("LiDAR octree LOD", () => {
  it("builds an octree with children when point count exceeds leaf limit", () => {
    const positions = new Float32Array(60_000 * 3);
    for (let i = 0; i < 60_000; i++) {
      positions[i * 3] = i % 100;
      positions[i * 3 + 1] = (i * 2) % 100;
      positions[i * 3 + 2] = (i * 3) % 50;
    }
    const root = buildOctree(positions, 60_000);
    assert.equal(root.pointCount, 60_000);
    assert.ok(root.children.length > 0);
  });

  it("selects coarser nodes when camera is zoomed out", () => {
    const positions = new Float32Array([
      0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3,
    ]);
    const root = buildOctree(positions, 4);
    const far = selectLodNodes(root, { zoom: 4, pitch: 0, center: [1.5, 1.5] });
    const near = selectLodNodes(root, { zoom: 16, pitch: 60, center: [1.5, 1.5] });
    assert.ok(far.length <= near.length);
    assert.ok(far.length >= 1);
  });
});
