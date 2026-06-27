import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { runTopologyOp, validateFeatures } from "@survey/topology/operations";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const parcelPath = join(root, "sample-data/survey/parcel/cadastral-parcels.geojson");
const invalidPath = join(root, "sample-data/survey/topology/invalid-polygons.geojson");

function gridAreaM2(ring: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i]!;
    const [x1, y1] = ring[i + 1]!;
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum) / 2;
}

describe("TopologyEngine operations", () => {
  it("unions adjacent cadastral parcels", () => {
    const fc = JSON.parse(readFileSync(parcelPath, "utf8")) as GeoJSON.FeatureCollection;
    const result = runTopologyOp("union", { features: fc.features });
    assert.equal(result.op, "union");
    assert.equal(result.featureCount, 1);
    const ring = (result.features[0]!.geometry as GeoJSON.Polygon).coordinates[0] as [
      number,
      number,
    ][];
    const area = gridAreaM2(ring);
    assert.equal(area, 20_000);
  });

  it("detects self-intersecting polygons in invalid sample", () => {
    const fc = JSON.parse(readFileSync(invalidPath, "utf8")) as GeoJSON.FeatureCollection;
    const report = validateFeatures(fc.features);
    assert.equal(report.valid, false);
    assert.ok(report.issues.some((i) => i.code === "self-intersection"));
  });

  it("repairs bowtie polygon with buffer-zero", () => {
    const fc = JSON.parse(readFileSync(invalidPath, "utf8")) as GeoJSON.FeatureCollection;
    const bowtie = fc.features.find((f) => f.properties?.id === "bowtie");
    assert.ok(bowtie);
    const result = runTopologyOp("repair", { feature: bowtie, strategy: "buffer-zero" });
    assert.ok(result.featureCount >= 1);
    const repaired = validateFeatures(result.features);
    assert.equal(repaired.valid, true);
  });
});
