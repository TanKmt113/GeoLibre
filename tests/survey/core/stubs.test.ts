import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  pointCloudLayerStub,
  rasterServiceStub,
} from "../../../packages/survey-core/src/interfaces/stubs.ts";

describe("Phase 5 data stubs", () => {
  it("point cloud stub pings with planned phase", async () => {
    const ping = await pointCloudLayerStub.ping();
    assert.equal(ping.status, "stub");
    assert.equal(ping.plannedPhase, 5);
    assert.ok(pointCloudLayerStub.supportedFormats.includes("las"));
  });

  it("raster service stub pings with planned phase", async () => {
    const ping = await rasterServiceStub.ping();
    assert.equal(ping.status, "stub");
    assert.equal(ping.plannedPhase, 5);
    assert.ok(rasterServiceStub.supportedFormats.includes("cog"));
  });
});
