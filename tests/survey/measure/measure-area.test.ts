import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { runGeometryOperation } from "@survey/geometry/operations";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const parcelPath = join(root, "sample-data/survey/parcel/cadastral-parcels.geojson");

function gridAreaM2(ring: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i]!;
    const [x1, y1] = ring[i + 1]!;
    sum += x0 * y1 - x1 * y0;
  }
  return Math.abs(sum) / 2;
}

describe("survey measure — parcel reference area", () => {
  it("matches area_m2 on cadastral-parcels sample (grid coords)", () => {
    const fc = JSON.parse(readFileSync(parcelPath, "utf8")) as GeoJSON.FeatureCollection;
    const lot = fc.features.find((f) => f.properties?.parcelId === "LOT-001");
    assert.ok(lot?.geometry?.type === "Polygon");
    const ring = (lot.geometry as GeoJSON.Polygon).coordinates[0] as [number, number][];
    const computed = gridAreaM2(ring);
    assert.equal(computed, lot.properties?.area_m2);
    assert.equal(computed, 10_000);
  });

  it("measures area on a WGS84 square near 100 m²", () => {
    const lat = 10.86;
    const dLat = 100 / 111_320;
    const dLng = 100 / (111_320 * Math.cos((lat * Math.PI) / 180));
    const ring: GeoJSON.Position[] = [
      [105.0, lat],
      [105.0 + dLng, lat],
      [105.0 + dLng, lat + dLat],
      [105.0, lat + dLat],
      [105.0, lat],
    ];
    const result = runGeometryOperation("area", {
      geometry: { type: "Polygon", coordinates: [ring] },
      units: "meters",
    });
    assert.equal(result.op, "area");
    assert.ok(Math.abs(result.value - 10_000) < 50, `expected ~10000 m², got ${result.value}`);
  });
});
