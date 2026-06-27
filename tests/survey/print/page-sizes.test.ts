import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PAGE_SIZE_MM,
  resolvePageSizeMm,
  mmToPt,
} from "../../../packages/survey-print/src/page-sizes.ts";

describe("print page sizes", () => {
  it("resolves A3 dimensions", () => {
    const size = resolvePageSizeMm("A3");
    assert.equal(size.widthMm, 297);
    assert.equal(size.heightMm, 420);
  });

  it("resolves custom dimensions", () => {
    const size = resolvePageSizeMm({ widthMm: 200, heightMm: 300 });
    assert.deepEqual(size, { widthMm: 200, heightMm: 300 });
  });

  it("converts mm to PDF points", () => {
    assert.ok(Math.abs(mmToPt(25.4) - 72) < 0.01);
  });

  it("defines all ISO A sizes", () => {
    for (const key of ["A4", "A3", "A2", "A1", "A0"] as const) {
      assert.ok(PAGE_SIZE_MM[key].widthMm > 0);
    }
  });
});
