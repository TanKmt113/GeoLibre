import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LabelController } from "../../../packages/survey-map/src/label-controller.ts";
import type { LabelRule } from "../../../packages/survey-core/src/types/labels.ts";

describe("LabelController", () => {
  it("evaluates zoom scale filters", () => {
    const ctrl = new LabelController();
    const rules: LabelRule[] = [
      {
        id: "r1",
        layerId: "l1",
        expression: "{name}",
        priority: 1,
        halo: true,
        placement: "point",
        minScale: 12,
        maxScale: 18,
      },
    ];
    ctrl.setRules(rules);
    assert.equal(ctrl.evaluateScale(10).length, 0);
    assert.equal(ctrl.evaluateScale(14).length, 1);
    assert.equal(ctrl.evaluateScale(20).length, 0);
  });
});
