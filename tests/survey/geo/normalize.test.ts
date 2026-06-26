import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeToFeatureCollection } from "@survey/import/worker";

describe("normalizeToFeatureCollection", () => {
  it("wraps a single Feature", () => {
    const feature: GeoJSON.Feature = {
      type: "Feature",
      properties: {},
      geometry: { type: "Point", coordinates: [0, 0] },
    };
    const fc = normalizeToFeatureCollection(feature);
    assert.equal(fc.type, "FeatureCollection");
    assert.equal(fc.features.length, 1);
  });

  it("wraps bare geometry", () => {
    const fc = normalizeToFeatureCollection({
      type: "Point",
      coordinates: [1, 2],
    });
    assert.equal(fc.features[0]?.geometry?.type, "Point");
  });
});
