import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bookmarkToCamera,
  createBookmark,
} from "../../../packages/survey-scene/src/camera-bookmarks.ts";

describe("scene bookmarks", () => {
  it("creates a bookmark from camera state", () => {
    const bm = createBookmark("Overview", {
      center: [105.85, 21.03],
      zoom: 12,
      bearing: 15,
      pitch: 45,
      projection: "perspective",
    });
    assert.match(bm.id, /^bm-/);
    assert.equal(bm.name, "Overview");
    assert.deepEqual(bm.center, [105.85, 21.03]);
    assert.equal(bm.pitch, 45);
  });

  it("restores camera state from bookmark", () => {
    const bm = createBookmark("North", {
      center: [1, 2],
      zoom: 8,
      bearing: 90,
      pitch: 0,
      projection: "orthographic",
    });
    const cam = bookmarkToCamera(bm);
    assert.deepEqual(cam.center, [1, 2]);
    assert.equal(cam.projection, "orthographic");
    assert.notEqual(cam.center, bm.center);
  });
});
