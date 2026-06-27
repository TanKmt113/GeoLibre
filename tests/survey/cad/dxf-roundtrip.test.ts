import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDxfBuffer } from "../../../packages/survey-cad/src/dxf/parser.ts";
import { mapDxfToFeatures } from "../../../packages/survey-cad/src/dxf/entity-mapper.ts";
import { writeDxf } from "../../../packages/survey-cad/src/dxf/writer.ts";

const FIXTURES = [
  "mixed-entities-r12.dxf",
  "mixed-entities-r2000.dxf",
] as const;

describe("DXF round-trip", () => {
  for (const name of FIXTURES) {
    it(`preserves entity count for ${name}`, () => {
      const path = new URL(`../../../sample-data/survey/cad/${name}`, import.meta.url);
      const buffer = readFileSync(path);
      const dxf = parseDxfBuffer(
        buffer.buffer.slice(
          buffer.byteOffset,
          buffer.byteOffset + buffer.byteLength,
        ),
      );
      const { features } = mapDxfToFeatures(dxf, { expandBlocks: true });
      const out = writeDxf({ features, layers: [] }, { metricUnits: true });
      const roundTrip = parseDxfBuffer(out, "utf-8");
      const mapped = mapDxfToFeatures(roundTrip, { expandBlocks: true });
      assert.ok(mapped.features.length >= features.length);
    });
  }
});
