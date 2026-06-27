import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { symbolRegistry } from "../../../packages/survey-core/src/symbols/symbol-registry.ts";
import { BUILTIN_TEMPLATES } from "../../../packages/survey-core/src/templates/builtin-templates.ts";
import { layersFromTemplate } from "../../../packages/survey-core/src/templates/apply-template.ts";

describe("symbol registry", () => {
  it("lists built-in survey symbols", () => {
    const symbols = symbolRegistry.list();
    assert.ok(symbols.some((s) => s.id === "boundary-stone"));
  });

  it("registers plugin symbols", () => {
    const unsub = symbolRegistry.registerPluginSymbol({
      id: "plugin-test",
      name: "Test",
      category: "custom",
      glyph: "★",
      defaultSizeM: 1,
      anchor: [0.5, 0.5],
      pluginId: "test",
    });
    assert.ok(symbolRegistry.get("plugin-test"));
    unsub();
    assert.equal(symbolRegistry.get("plugin-test"), undefined);
  });
});

describe("builtin templates", () => {
  it("ships cadastre, planning, and engineering templates", () => {
    assert.equal(BUILTIN_TEMPLATES.length, 3);
    const cadastre = BUILTIN_TEMPLATES.find((t) => t.id === "cadastre-vn");
    assert.ok(cadastre);
    const layers = layersFromTemplate(cadastre!);
    assert.ok(layers.length >= 2);
  });
});
