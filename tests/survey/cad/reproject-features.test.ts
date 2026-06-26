import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ProjectionRegistry,
  Proj4Transformer,
} from "@survey/coords";
import vn2000Zones from "../../../packages/survey-coords/data/vn2000-zones.json";
import { mapDxfToFeatures } from "../../../packages/survey-cad/src/dxf/entity-mapper.ts";
import { parseDxfBuffer } from "../../../packages/survey-cad/src/dxf/parser.ts";
import {
  isProjectedGridCoords,
  reprojectFeatures,
  sampleCoordsFromFeatures,
} from "../../../packages/survey-cad/src/geo/reproject-features.ts";

const FIXTURE = new URL(
  "../../../sample-data/survey/cad/mixed-entities-r12.dxf",
  import.meta.url,
);

describe("DXF reprojection", () => {
  it("detects VN-2000 grid coords and reprojects to WGS84", () => {
    const buffer = readFileSync(FIXTURE);
    const dxf = parseDxfBuffer(
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
    );
    const { features } = mapDxfToFeatures(dxf, { expandBlocks: true });
    const samples = sampleCoordsFromFeatures(features);
    assert.ok(isProjectedGridCoords(samples));

    const registry = new ProjectionRegistry();
    registry.loadFromJson(vn2000Zones as Parameters<typeof registry.loadFromJson>[0]);
    const transformer = new Proj4Transformer(registry);
    const wgs84 = reprojectFeatures(
      features,
      transformer,
      "vn2000-ha-noi-3",
      "wgs84",
    );

    for (const f of wgs84) {
      const samples = sampleCoordsFromFeatures([f]);
      for (const [lon, lat] of samples) {
        assert.ok(lon >= -180 && lon <= 180, `lon ${lon} out of range`);
        assert.ok(lat >= -90 && lat <= 90, `lat ${lat} out of range`);
      }
    }
  });
});
