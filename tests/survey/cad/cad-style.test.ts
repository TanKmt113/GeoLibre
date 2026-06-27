import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCadStyle } from "../../../packages/survey-cad/src/styles/cad-style.ts";
import { cadColorToHex } from "../../../packages/survey-cad/src/styles/cad-color.ts";
import { ensureMapVisibleColor } from "../../../packages/survey-cad/src/styles/cad-color.ts";
import { hasCadTextLabels } from "../../../packages/survey-cad/src/geo/cad-text-detect.ts";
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

  it("uses stroke-only polygons when polygonFill is false", () => {
    const style = buildCadStyle("Polygon", 3, { polygonFill: false });
    assert.equal(style.polygon?.fillOpacity, 0);
    assert.ok(style.polygon?.strokeWidth && style.polygon.strokeWidth > 0);
  });

  it("adds label layer for CAD text imports", () => {
    const style = buildCadStyle("Point", 5, { textLabels: true });
    const layers = toMapLibreLayers("text-layer", style);
    assert.ok(layers.some((l) => l.id.endsWith("-cad-labels")));
    assert.equal(style.label?.attributeKey, "label");
  });

  it("maps ACI and true-color values", () => {
    assert.equal(cadColorToHex(1), "#ff0000");
    assert.equal(cadColorToHex(0x00ff00), "#00ff00");
    assert.match(cadColorToHex(undefined, "Bo_boundary"), /^#[0-9a-f]{6}$/i);
  });

  it("remaps near-white CAD colors for light basemaps", () => {
    const remapped = cadColorToHex(7, "DIEN_TICHA");
    assert.notEqual(remapped.toLowerCase(), "#ffffff");
    assert.equal(ensureMapVisibleColor("#ffffff", "Bo_ranh"), cadColorToHex(undefined, "Bo_ranh"));
  });

  it("detects TEXT/MTEXT label features", () => {
    assert.equal(
      hasCadTextLabels([
        {
          id: "1",
          type: "Feature",
          geometry: { type: "Point", coordinates: [0, 0] },
          properties: {
            label: "A-01",
            _cad: { entityType: "TEXT" },
          },
          layerId: "",
        },
      ]),
      true,
    );
  });
});
