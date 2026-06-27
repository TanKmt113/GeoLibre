import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DemGrid } from "../../../packages/survey-terrain/src/dem-loader.ts";
import { resampleProfile } from "../../../packages/survey-terrain/src/profile.ts";

function makeGrid(elevations: number[][]): DemGrid {
  const height = elevations.length;
  const width = elevations[0]!.length;
  const flat = new Float32Array(width * height);
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      flat[r * width + c] = elevations[r]![c]!;
    }
  }
  return {
    id: "dem-test",
    uri: "test.tif",
    width,
    height,
    elevations: flat,
    originX: 0,
    originY: 2,
    resX: 0.01,
    resY: 0.01,
    nodata: null,
    bounds: [0, 0, width * 0.01, height * 0.01],
  };
}

describe("terrain profile", () => {
  it("resamples elevation along a line", () => {
    const grid = makeGrid([
      [10, 20],
      [30, 40],
    ]);
    const samples = resampleProfile(
      grid,
      [
        [0, 2],
        [0.01, 1.99],
      ],
      5,
    );
    assert.ok(samples.length >= 2);
    assert.equal(samples[0]!.elevationM, 10);
    assert.ok(samples[samples.length - 1]!.distanceM > 0);
  });
});
