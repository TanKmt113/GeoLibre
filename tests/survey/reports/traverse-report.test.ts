import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runCogoOp } from "../../../packages/survey-cogo/src/operations/index.ts";
import { buildTraverseReport } from "../../../packages/survey-reports/src/templates/traverse-report.ts";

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

describe("traverse report", () => {
  it("matches reference closure and point count", () => {
    const result = runCogoOp("traverse", TRAVERSE);
    const report = buildTraverseReport(result);
    assert.equal(report.summary?.closureErrorM, EXPECTED.traverse.closureErrorM);
    const points = report.rows.filter((r) => r.section === "point");
    assert.ok(points.length >= EXPECTED.traverse.adjustedPoints.length);
    const p1 = points.find((r) => r.station === "P1");
    assert.ok(p1);
    assert.equal(p1.easting, EXPECTED.traverse.adjustedPoints[0].easting);
    assert.equal(p1.northing, EXPECTED.traverse.adjustedPoints[0].northing);
  });
});
