import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateBounds, countFeatures } from "@survey/import";
import type { GeoFeature } from "@survey/core";

describe("calculateBounds", () => {
  it("returns bbox for point features", () => {
    const features: GeoFeature[] = [
      {
        id: "1",
        type: "Feature",
        geometry: { type: "Point", coordinates: [1, 2] },
        properties: {},
        layerId: "",
      },
      {
        id: "2",
        type: "Feature",
        geometry: { type: "Point", coordinates: [3, 4] },
        properties: {},
        layerId: "",
      },
    ];
    const bounds = calculateBounds(features);
    assert.deepEqual(bounds, [1, 2, 3, 4]);
    assert.equal(countFeatures(features), 2);
  });
});
