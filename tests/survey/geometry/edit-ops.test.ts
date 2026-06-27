import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extendLine, trimLine } from "@survey/geometry";

const lineA: GeoJSON.LineString = {
  type: "LineString",
  coordinates: [
    [0, 0],
    [10, 10],
  ],
};

const lineB: GeoJSON.LineString = {
  type: "LineString",
  coordinates: [
    [0, 10],
    [10, 0],
  ],
};

describe("edit-ops", () => {
  it("trims crossing lines at intersection", () => {
    const trimmed = trimLine(lineA, lineB, [2, 2]);
    assert.equal(trimmed.type, "LineString");
    assert.ok(trimmed.coordinates.length >= 2);
    const hasIntersection = trimmed.coordinates.some(
      (c) => Math.abs(c[0]! - 5) < 0.1 && Math.abs(c[1]! - 5) < 0.1,
    );
    assert.ok(hasIntersection, "trimmed segment should meet at [5,5]");
  });

  it("extends line to boundary", () => {
    const extended = extendLine(
      { type: "LineString", coordinates: [[1, 1], [3, 3]] },
      lineB,
      [1, 1],
    );
    assert.ok(extended.coordinates.length >= 2);
  });
});
