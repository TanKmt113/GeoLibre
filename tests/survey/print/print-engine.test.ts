import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import { PrintEngine } from "../../../packages/survey-print/src/print-layout.ts";
import type { PrintLayout } from "../../../packages/survey-print/src/types.ts";

describe("PrintEngine", () => {
  let layouts: PrintLayout[];

  beforeEach(() => {
    layouts = [];
  });

  const engine = () =>
    new PrintEngine({
      getLayouts: () => layouts,
      setLayouts: (next) => {
        layouts = next;
      },
      captureMap: async () => "data:image/png;base64,test",
    });

  it("creates a default A3 layout", () => {
    const layout = engine().createLayout({ name: "Test" });
    assert.equal(layout.name, "Test");
    assert.equal(layout.pageSize, "A3");
    assert.ok(layout.elements.length >= 3);
    assert.equal(layouts.length, 1);
  });

  it("updates layout fields", () => {
    const e = engine();
    const layout = e.createLayout({});
    const updated = e.updateLayout(layout.id, { name: "Renamed", dpi: 150 });
    assert.equal(updated.name, "Renamed");
    assert.equal(updated.dpi, 150);
  });
});
