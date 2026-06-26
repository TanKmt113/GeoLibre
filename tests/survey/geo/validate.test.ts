import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateFeatureCollection } from "@survey/import";

describe("validateFeatureCollection", () => {
  it("rejects empty collections", () => {
    const result = validateFeatureCollection({
      type: "FeatureCollection",
      features: [],
    });
    assert.equal(result.valid, false);
    assert.equal(result.errors[0]?.code, "EMPTY_FILE");
  });

  it("accepts valid collection", () => {
    const result = validateFeatureCollection({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [0, 0] },
          properties: {},
        },
      ],
    });
    assert.equal(result.valid, true);
  });
});
