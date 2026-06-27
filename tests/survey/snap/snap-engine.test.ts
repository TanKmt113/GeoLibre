import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SnapEngine } from "@survey/snap";
import type { GeoFeature } from "@survey/core";

describe("SnapEngine", () => {
  it("snaps to endpoint within tolerance", async () => {
    const engine = new SnapEngine();
    engine.configure({ toleranceM: 50, modes: ["endpoint"] });
    const features: GeoFeature[] = [
      {
        id: "line-1",
        type: "Feature",
        layerId: "L1",
        geometry: {
          type: "LineString",
          coordinates: [
            [105.8, 21.0],
            [105.81, 21.01],
          ],
        },
        properties: {},
      },
    ];
    await engine.rebuildIndex([
      { layerId: "L1", features, revision: 1, editable: true },
    ]);
    const hit = engine.hitTest([105.8, 21.0001], { activeModes: ["endpoint"] });
    assert.ok(hit);
    assert.equal(hit.mode, "endpoint");
    assert.ok(hit.distanceM < 50);
  });
});
