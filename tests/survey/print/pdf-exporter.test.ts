import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { exportLayoutToPdf } from "../../../packages/survey-print/src/pdf-exporter.ts";
import { defaultPrintElements } from "../../../packages/survey-print/src/print-layout.ts";

const TINY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("PDF exporter", () => {
  it("exports an A3 layout to PDF blob", async () => {
    const blob = await exportLayoutToPdf({
      layout: {
        id: "l1",
        name: "Test layout",
        pageSize: "A3",
        dpi: 300,
        mapFrame: { center: [105.84, 21.03], zoom: 14, crs: "wgs84" },
        elements: defaultPrintElements(),
        crsDisplay: "VN-2000",
      },
      mapImageDataUrl: TINY_PNG,
    });
    assert.equal(blob.type, "application/pdf");
    assert.ok(blob.size > 1000);
  });

  it("supports custom page size", async () => {
    const blob = await exportLayoutToPdf({
      layout: {
        id: "l2",
        name: "Custom",
        pageSize: { widthMm: 200, heightMm: 300 },
        dpi: 150,
        mapFrame: { center: [0, 0], zoom: 10, crs: "wgs84" },
        elements: [],
        crsDisplay: "WGS84",
      },
      mapImageDataUrl: TINY_PNG,
      options: { pageSize: { widthMm: 200, heightMm: 300 } },
    });
    assert.ok(blob.size > 500);
  });
});
