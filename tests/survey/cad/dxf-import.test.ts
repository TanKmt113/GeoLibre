import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseDxfBuffer } from "../../../packages/survey-cad/src/dxf/parser.ts";
import { mapDxfToFeatures } from "../../../packages/survey-cad/src/dxf/entity-mapper.ts";
import { extractImportedCadLayers } from "../../../packages/survey-cad/src/dxf/style-extractor.ts";

const FIXTURE = new URL(
  "../../../sample-data/survey/cad/mixed-entities-r12.dxf",
  import.meta.url,
);

describe("DXF import", () => {
  it("parses R12 fixture and maps entities", () => {
    const buffer = readFileSync(FIXTURE);
    const dxf = parseDxfBuffer(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
    const layers = extractImportedCadLayers(dxf);
    assert.ok(layers.some((l) => l.name === "BOUNDARY"));

    const { features, warnings } = mapDxfToFeatures(dxf, { expandBlocks: true });
    assert.ok(features.length >= 3);
    assert.ok(features.every((f) => f.properties?.cadLayer === "BOUNDARY"));
    assert.equal(warnings.length, 0);
  });
});
