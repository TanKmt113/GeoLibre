import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCadStyle } from "../../../packages/survey-cad/src/styles/cad-style.ts";
import { toMapLibreLayers } from "../../../packages/survey-map/src/style/maplibre-style.ts";

describe("CAD layer style", () => {
  it("builds MapLibre layers for mixed geometry", () => {
    const style = buildCadStyle("mixed");
    const layers = toMapLibreLayers("test-layer", style);
    assert.ok(layers.length >= 2, "expected point and line render layers");
  });

  it("builds line layers for LineString geometry", () => {
    const style = buildCadStyle("LineString", 1);
    const layers = toMapLibreLayers("test-layer", style);
    assert.ok(layers.some((l) => l.type === "line"));
  });
});
