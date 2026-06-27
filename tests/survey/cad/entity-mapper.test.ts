import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDxfBuffer } from "../../../packages/survey-cad/src/dxf/parser.ts";
import { mapDxfToFeatures } from "../../../packages/survey-cad/src/dxf/entity-mapper.ts";

const FIXTURE = new URL(
  "../../../sample-data/survey/cad/mixed-entities-r12.dxf",
  import.meta.url,
);

describe("DXF entity mapper", () => {
  it("maps entities with cadLayer and geometry types", () => {
    const buffer = readFileSync(FIXTURE);
    const dxf = parseDxfBuffer(
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
    );
    const { features, warnings } = mapDxfToFeatures(dxf, { expandBlocks: true });
    assert.ok(features.length >= 3);
    assert.ok(
      features.some(
        (f) =>
          f.geometry?.type === "LineString" ||
          f.geometry?.type === "Point" ||
          f.geometry?.type === "Polygon",
      ),
    );
    assert.ok(features.every((f) => f.properties?.cadLayer === "BOUNDARY"));
    assert.equal(warnings.length, 0);
  });
});
