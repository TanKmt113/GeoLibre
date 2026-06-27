import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runCogoOp } from "../../../packages/survey-cogo/src/operations/index.ts";

const TRAVERSE = JSON.parse(
  readFileSync(
    new URL("../../../sample-data/survey/cogo/closed-traverse.json", import.meta.url),
    "utf8",
  ),
);
const EXPECTED = JSON.parse(
  readFileSync(
    new URL("../../../sample-data/survey/cogo/expected-results.json", import.meta.url),
    "utf8",
  ),
);
const RESECTION = JSON.parse(
  readFileSync(
    new URL("../../../sample-data/survey/cogo/resection.json", import.meta.url),
    "utf8",
  ),
);

describe("CogoEngine", () => {
  it("runs closed traverse within 5 mm tolerance", () => {
    const result = runCogoOp("traverse", TRAVERSE);
    assert.equal(result.metrics?.closureErrorM ?? 1, 0);
    const last = result.points?.[result.points.length - 1];
    const first = result.points?.[0];
    assert.ok(last && first);
    const err = Math.hypot(
      last.easting - EXPECTED.traverse.adjustedPoints[0].easting,
      last.northing - EXPECTED.traverse.adjustedPoints[0].northing,
    );
    assert.ok(err < 0.005, `closure ${err} m`);
  });

  it("solves resection near expected station", () => {
    const result = runCogoOp("resection", {
      controls: RESECTION.controls,
      observations: RESECTION.observations,
    });
    const station = result.points?.[0];
    assert.ok(station);
    const err = Math.hypot(
      station.easting - RESECTION.expectedStation.easting,
      station.northing - RESECTION.expectedStation.northing,
    );
    assert.ok(err < 0.5, `residual ${err} m`);
  });

  it("computes forward coordinate", () => {
    const result = runCogoOp("forward", {
      from: { easting: 500000, northing: 1200000 },
      bearing: 90,
      distance: 100,
    });
    const pt = result.points?.[0];
    assert.ok(pt);
    assert.ok(Math.abs(pt.easting - 500100) < 0.001);
    assert.ok(Math.abs(pt.northing - 1200000) < 0.001);
  });
});
