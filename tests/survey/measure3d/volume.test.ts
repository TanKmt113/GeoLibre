import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DemGrid } from "../../../packages/survey-terrain/src/dem-loader.ts";
import { computeVolumeOnDem } from "../../../packages/survey-measure3d/src/operations/volume.ts";

function flatGrid(z: number): DemGrid {
  return {
    id: "flat",
    uri: "flat.tif",
    width: 3,
    height: 3,
    elevations: new Float32Array(9).fill(z),
    originX: 0,
    originY: 0.02,
    resX: 0.01,
    resY: 0.01,
    nodata: null,
    bounds: [0, 0, 0.03, 0.02],
  };
}

describe("measure3d volume", () => {
  it("computes fill volume above a flat reference", () => {
    const grid = flatGrid(12);
    const polygon: [number, number][] = [
      [0, 0.02],
      [0.03, 0.02],
      [0.03, 0],
      [0, 0],
      [0, 0.02],
    ];
    const result = computeVolumeOnDem(grid, polygon, 10);
    assert.ok(result.cellCount >= 6);
    assert.ok(result.fillM3 > 0);
    assert.equal(result.cutM3, 0);
    assert.equal(result.baseElevationM, 10);
  });
});
