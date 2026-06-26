import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CrsDetector } from "@survey/coords";
import { ProjectionRegistry } from "@survey/coords";

describe("CrsDetector", () => {
  it("detects WGS84 from Vietnam geographic bounds", async () => {
    const registry = new ProjectionRegistry();
    const detector = new CrsDetector(registry);
    const result = await detector.detectFromBounds(
      [105.8, 21.0, 105.9, 21.1],
      [[105.8342, 21.0278]],
    );
    assert.equal(result.projectionId, "wgs84");
    assert.ok(result.confidence >= 0.8);
    assert.equal(result.requiresWizard, false);
  });

  it("requires wizard for ambiguous grid coordinates", async () => {
    const registry = new ProjectionRegistry();
    const detector = new CrsDetector(registry);
    const result = await detector.detectFromBounds(
      [200000, 2200000, 600000, 2400000],
      [[584000, 2295000]],
    );
    assert.ok(result.requiresWizard);
    assert.ok(result.candidates.length >= 2);
  });
});
