import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FileDetector } from "@survey/import";
import { ImporterRegistry } from "@survey/import";
import { createBuiltinImporters } from "@survey/import";

describe("FileDetector", () => {
  it("detects geojson by extension", () => {
    const registry = new ImporterRegistry();
    for (const imp of createBuiltinImporters({ geojson: "url" })) {
      registry.register(imp);
    }
    const detector = new FileDetector();
    const file = new File(['{"type":"FeatureCollection","features":[]}'], "test.geojson", {
      type: "application/geo+json",
    });
    const result = detector.detect(file, registry);
    assert.equal(result?.id, "geojson");
  });

  it("detects csv by extension", () => {
    const registry = new ImporterRegistry();
    for (const imp of createBuiltinImporters({ csv: "url" })) {
      registry.register(imp);
    }
    const detector = new FileDetector();
    const file = new File(["x,y\n1,2"], "points.csv", { type: "text/csv" });
    assert.equal(detector.detect(file, registry)?.id, "csv");
  });
});

describe("ImporterRegistry", () => {
  it("registers and lists by priority", () => {
    const registry = new ImporterRegistry();
    registry.register({
      id: "a",
      label: "A",
      extensions: [".a"],
      supported: true,
      priority: 1,
    });
    registry.register({
      id: "b",
      label: "B",
      extensions: [".b"],
      supported: true,
      priority: 5,
    });
    assert.equal(registry.list()[0]?.id, "b");
    assert.equal(registry.get("a")?.label, "A");
  });
});
