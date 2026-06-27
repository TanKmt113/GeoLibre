import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseDxfBuffer } from "../../../packages/survey-cad/src/dxf/parser.ts";
import { mapDxfToFeatures } from "../../../packages/survey-cad/src/dxf/entity-mapper.ts";
import { writeDxf } from "../../../packages/survey-cad/src/dxf/writer.ts";

const FIXTURE = new URL(
  "../../../sample-data/survey/cad/mixed-entities-r12.dxf",
  import.meta.url,
);

describe("DXF export", () => {
  it("writes metric DXF with INSUNITS and round-trips entities", () => {
    const buffer = readFileSync(FIXTURE);
    const dxf = parseDxfBuffer(
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
    );
    const { features } = mapDxfToFeatures(dxf, { expandBlocks: true });
    const out = writeDxf({ features, layers: [] }, { metricUnits: true });
    const text = new TextDecoder().decode(out);
    assert.match(text, /\$INSUNITS/);
    assert.match(text, /70\n6\n/);
    assert.match(text, /\$EXTMIN/);
    assert.match(text, /SECTION\n2\nENTITIES/);
    assert.match(text, /LWPOLYLINE|LINE|POINT/);

    const roundTrip = parseDxfBuffer(out, "utf-8");
    const mapped = mapDxfToFeatures(roundTrip);
    assert.ok(mapped.features.length >= features.length);
  });
});
