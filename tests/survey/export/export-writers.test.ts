import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runExport } from "@survey/export/writers";

const sampleRows = [
  { __feature_id: "p1", __lon: 105.8, __lat: 21.0, name: "A", elevation: 12 },
  { __feature_id: "p2", __lon: 105.9, __lat: 21.1, name: "B", elevation: 34 },
];

describe("export writers", () => {
  it("writes CSV with geometry columns", () => {
    const result = runExport({
      format: "csv",
      fileName: "stations",
      rows: sampleRows,
      includeGeometry: true,
    });
    const text = new TextDecoder().decode(result.data);
    assert.equal(result.fileName, "stations.csv");
    assert.match(text, /__lon/);
    assert.match(text, /105\.8/);
    assert.match(text, /A/);
  });

  it("writes GeoJSON feature collection", () => {
    const result = runExport({
      format: "geojson",
      fileName: "out",
      rows: sampleRows,
      includeGeometry: true,
    });
    const fc = JSON.parse(new TextDecoder().decode(result.data)) as GeoJSON.FeatureCollection;
    assert.equal(fc.type, "FeatureCollection");
    assert.equal(fc.features.length, 2);
    assert.deepEqual(fc.features[0]?.geometry, {
      type: "Point",
      coordinates: [105.8, 21],
    });
  });

  it("stubs shapefile export", () => {
    assert.throws(
      () =>
        runExport({
          format: "shapefile",
          fileName: "out",
          rows: sampleRows,
          includeGeometry: true,
        }),
      /not implemented/i,
    );
  });
});
