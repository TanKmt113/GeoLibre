import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { GeoFeature } from "@survey/core";
import { SpatialIndex } from "@survey/spatial";

function pointFeature(id: string, x: number, y: number): GeoFeature {
  return {
    id,
    type: "Feature",
    geometry: { type: "Point", coordinates: [x, y] },
    properties: {},
    layerId: "test",
  };
}

describe("SpatialIndex", () => {
  it("queries bbox and nearest point", async () => {
    const index = new SpatialIndex();
    const features = [
      pointFeature("a", 105.8, 21.0),
      pointFeature("b", 105.85, 21.05),
      pointFeature("c", 106.0, 21.2),
    ];
    await index.build("layer-1", features, 1);

    const hits = index.queryBBox("layer-1", [105.82, 21.01, 105.9, 21.1]);
    assert.ok(hits.includes("b"));
    assert.equal(hits.includes("c"), false);

    const nearest = index.nearest("layer-1", [105.84, 21.04], 1);
    assert.deepEqual(nearest, ["b"]);
  });

  it("skips rebuild when revision unchanged", async () => {
    const index = new SpatialIndex();
    const features = [pointFeature("a", 1, 1)];
    await index.build("layer-1", features, 3);
    assert.equal(index.getFeatureCount("layer-1"), 1);
    await index.rebuildIfStale("layer-1", 3, features);
    assert.equal(index.getFeatureCount("layer-1"), 1);
  });
});
