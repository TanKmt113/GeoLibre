import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ProjectionRegistry } from "@survey/coords";
import vn2000Zones from "../../../packages/survey-coords/data/vn2000-zones.json" with { type: "json" };

describe("ProjectionRegistry", () => {
  it("loads VN-2000 zones and finds Hanoi 3° zone", async () => {
    const registry = new ProjectionRegistry();
    await registry.loadBundle(vn2000Zones);
    const hn = registry.get("vn2000-ha-noi-3");
    assert.ok(hn);
    assert.equal(hn?.zoneType, "3");
    assert.equal(hn?.provinceCode, "60");
    assert.ok(hn?.proj4?.includes("+proj=tmerc"));
  });

  it("lists standard CRS including WGS84", () => {
    const registry = new ProjectionRegistry();
    assert.ok(registry.get("wgs84"));
    assert.ok(registry.lookupFromEpsg(4326));
  });
});
