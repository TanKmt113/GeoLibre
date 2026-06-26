import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { featuresFromCollection, validateFeatureCollection } from "@survey/import/worker";
import { runValidationRules } from "@survey/validate/rules";

describe("runValidationRules", () => {
  it("detects planted defects in defects.geojson", () => {
    const raw = readFileSync(
      new URL("../../../sample-data/survey/validation/defects.geojson", import.meta.url),
      "utf-8",
    );
    const fc = JSON.parse(raw) as GeoJSON.FeatureCollection;
    validateFeatureCollection(fc);
    const features = featuresFromCollection(fc);

    const findings = runValidationRules({
      features,
      context: { layerId: "test", crsAssigned: false },
    });

    const codes = new Set(findings.map((f) => f.code));
    assert.ok(codes.has("DUPLICATE_POINT"));
    assert.ok(codes.has("DEGENERATE_POLYGON"));
    assert.ok(codes.has("SUSPICIOUS_COORDINATES"));
    assert.ok(codes.has("MISSING_CRS"));
  });
});
