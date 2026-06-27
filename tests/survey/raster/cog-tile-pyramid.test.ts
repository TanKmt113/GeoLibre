import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeTileWindow,
  pickOverviewIndex,
  rasterTileCacheKey,
  tileCount,
} from "../../../packages/survey-raster/src/cog/tile-pyramid.ts";

describe("COG tile pyramid", () => {
  it("counts tiles along an axis", () => {
    assert.equal(tileCount(512), 2);
    assert.equal(tileCount(100), 1);
  });

  it("picks nearest overview for zoom level", () => {
    assert.equal(pickOverviewIndex(4, 1024, 1024, 0), 0);
    assert.equal(pickOverviewIndex(4, 1024, 1024, 2), 2);
  });

  it("computes pixel window for tile coordinates", () => {
    const { window, outWidth, outHeight } = computeTileWindow(500, 400, 1, 1);
    assert.deepEqual(window, [256, 256, 500, 400]);
    assert.equal(outWidth, 244);
    assert.equal(outHeight, 144);
  });

  it("builds stable raster cache keys", () => {
    assert.equal(
      rasterTileCacheKey("src-a", 3, 4, 5),
      "raster:src-a:3/4/5",
    );
  });
});
