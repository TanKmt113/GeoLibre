import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runGeometryOperation } from "@survey/geometry/operations";

describe("runGeometryOperation", () => {
  it("measures distance between two points", () => {
    const result = runGeometryOperation("distance", {
      from: [105.8, 21.0],
      to: [105.9, 21.1],
      units: "kilometers",
    });
    assert.equal(result.op, "distance");
    assert.ok(result.value > 10);
    assert.equal(result.geometry?.type, "LineString");
  });

  it("buffers a point geometry", () => {
    const result = runGeometryOperation("buffer", {
      geometry: { type: "Point", coordinates: [105.85, 21.03] },
      distance: 1,
      units: "kilometers",
    });
    assert.equal(result.op, "buffer");
    assert.ok(result.geometry);
  });
});
