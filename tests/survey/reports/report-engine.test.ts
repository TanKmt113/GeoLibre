import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ReportEngine } from "../../../packages/survey-reports/src/report-engine.ts";
import { runCogoOp } from "../../../packages/survey-cogo/src/operations/index.ts";

describe("ReportEngine", () => {
  it("generates traverse CSV report", async () => {
    const engine = new ReportEngine({
      getFeatures: () => [],
      getCogoResult: () => undefined,
      runTraverseFromInput: (input) => runCogoOp("traverse", input),
    });

    const artifact = await engine.generate({
      type: "traverse",
      format: "csv",
      options: {
        traverseInput: {
          points: [{ id: "P1", easting: 500000, northing: 1200000 }],
          legs: [{ bearing: 90, distance: 100 }],
        },
      },
    });

    assert.ok(artifact.rowCount >= 2);
    assert.ok(artifact.filename.endsWith(".csv"));
    const text = await artifact.blob.text();
    assert.match(text, /easting/);
  });

  it("lists built-in templates", () => {
    const engine = new ReportEngine({
      getFeatures: () => [],
      getCogoResult: () => undefined,
    });
    const templates = engine.listTemplates();
    assert.ok(templates.some((t) => t.type === "traverse"));
  });
});
