import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { ParcelEditor, featureArea } from "@survey/parcel";
import { runTopologyOp } from "@survey/topology/operations";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const parcelPath = join(root, "sample-data/survey/parcel/cadastral-parcels.geojson");

const callbacks = {
  isLayerEditable: () => true,
  splitPolygon: (polygon: GeoJSON.Feature, cutter: GeoJSON.LineString) =>
    runTopologyOp("split", { polygon, cutter }).features,
  mergePolygons: (features: GeoJSON.Feature[]) =>
    runTopologyOp("merge", { features }).features[0]!,
};

describe("ParcelEditor", () => {
  it("splits cadastral parcel with area conservation", () => {
    const fc = JSON.parse(readFileSync(parcelPath, "utf8")) as GeoJSON.FeatureCollection;
    const lot = fc.features.find((f) => f.properties?.parcelId === "LOT-001")!;
    const cutLine: GeoJSON.LineString = {
      type: "LineString",
      coordinates: [
        [500050, 1200000],
        [500050, 1200100],
      ],
    };

    const editor = new ParcelEditor("layer-1", callbacks);
    const result = editor.split(lot, { featureId: "LOT-001", cutLine });
    assert.equal(result.success, true);
    const parts = callbacks.splitPolygon(lot, cutLine);
    const areas = parts.map(featureArea);
    assert.equal(areas.reduce((a, b) => a + b, 0), 10_000);
  });

  it("merges adjacent parcels", () => {
    const fc = JSON.parse(readFileSync(parcelPath, "utf8")) as GeoJSON.FeatureCollection;
    const editor = new ParcelEditor("layer-1", callbacks);
    const ids = fc.features.map((f) => String(f.properties?.parcelId));
    const result = editor.merge(fc.features, { featureIds: ids });
    assert.equal(result.success, true);
  });

  it("blocks edit on locked layer", () => {
    const fc = JSON.parse(readFileSync(parcelPath, "utf8")) as GeoJSON.FeatureCollection;
    const lot = fc.features[0]!;
    const editor = new ParcelEditor("layer-1", {
      ...callbacks,
      isLayerEditable: () => false,
    });
    const cutLine: GeoJSON.LineString = {
      type: "LineString",
      coordinates: [
        [500050, 1200000],
        [500050, 1200100],
      ],
    };
    const result = editor.split(lot, { featureId: "x", cutLine });
    assert.equal(result.success, false);
    assert.equal(result.error?.code, "PARCEL_LOCKED_LAYER");
  });
});
