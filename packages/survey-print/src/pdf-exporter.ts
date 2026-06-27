import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { mmToPt, resolvePageSizeMm } from "./page-sizes.js";
import type {
  LayoutElement,
  MapFrameSpec,
  PdfExportOptions,
  PrintLayout,
} from "./types.js";
import { computeScaleBarMeters, formatGridLabel } from "./grid-math.js";

export interface PdfExportInput {
  layout: PrintLayout;
  mapImageDataUrl: string;
  options?: PdfExportOptions;
  layerNames?: Map<string, string>;
}

export async function exportLayoutToPdf(input: PdfExportInput): Promise<Blob> {
  const { layout, mapImageDataUrl, options, layerNames } = input;
  const pageSize = resolvePageSizeMm(options?.pageSize ?? layout.pageSize);
  const margins = options?.marginsMm ?? { top: 10, right: 10, bottom: 10, left: 10 };
  const pageW = mmToPt(pageSize.widthMm);
  const pageH = mmToPt(pageSize.heightMm);

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([pageW, pageH]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const mapX = mmToPt(margins.left);
  const mapY = mmToPt(margins.bottom);
  const mapW = pageW - mmToPt(margins.left + margins.right);
  const mapH = pageH - mmToPt(margins.top + margins.bottom);

  const pngBytes = dataUrlToBytes(mapImageDataUrl);
  const image = await pdf.embedPng(pngBytes);
  page.drawImage(image, { x: mapX, y: mapY, width: mapW, height: mapH });

  for (const el of layout.elements) {
    drawElement(page, el, layout.mapFrame, {
      font,
      bold,
      mapX,
      mapY,
      mapW,
      mapH,
      layerNames,
    });
  }

  page.drawText(layout.name, {
    x: mapX,
    y: pageH - mmToPt(margins.top) + 4,
    size: 10,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });

  const bytes = await pdf.save();
  return new Blob([bytes], { type: "application/pdf" });
}

function drawElement(
  page: ReturnType<PDFDocument["addPage"]>,
  el: LayoutElement,
  mapFrame: MapFrameSpec,
  ctx: {
    font: Awaited<ReturnType<PDFDocument["embedFont"]>>;
    bold: Awaited<ReturnType<PDFDocument["embedFont"]>>;
    mapX: number;
    mapY: number;
    mapW: number;
    mapH: number;
    layerNames?: Map<string, string>;
  },
): void {
  const x = mmToPt(el.type === "grid" ? 0 : el.x);
  const y = mmToPt(el.type === "grid" ? 0 : el.y);

  if (el.type === "north-arrow") {
    const size = mmToPt(el.sizeMm);
    const tipX = x + size / 2;
    const tipY = y + size;
    page.drawLine({ start: { x: tipX, y }, end: { x, y }, thickness: 1, color: rgb(0, 0, 0) });
    page.drawLine({ start: { x: tipX, y }, end: { x: x + size, y }, thickness: 1, color: rgb(0, 0, 0) });
    page.drawLine({ start: { x, y }, end: { x: x + size, y }, thickness: 1, color: rgb(0, 0, 0) });
    page.drawText("N", { x: tipX - 4, y: tipY + 2, size: 8, font: ctx.bold });
    return;
  }

  if (el.type === "scale-bar") {
    const maxW = mmToPt(el.maxWidthMm);
    const meters = computeScaleBarMeters(mapFrame, el.maxWidthMm);
    const barW = Math.min(maxW, maxW);
    page.drawLine({
      start: { x, y },
      end: { x: x + barW, y },
      thickness: 2,
      color: rgb(0, 0, 0),
    });
    page.drawText(`${meters} m`, { x, y: y + 6, size: 7, font: ctx.font });
    return;
  }

  if (el.type === "legend") {
    let row = 0;
    for (const layerId of el.layerIds) {
      const label = ctx.layerNames?.get(layerId) ?? layerId.slice(0, 8);
      page.drawText(`■ ${label}`, {
        x,
        y: y + row * 12,
        size: 8,
        font: ctx.font,
      });
      row += 1;
    }
    return;
  }

  if (el.type === "title-block") {
    let row = 0;
    for (const field of el.fields) {
      page.drawText(`${field.key}: ${field.value}`, {
        x,
        y: y - row * 11,
        size: 8,
        font: ctx.font,
      });
      row += 1;
    }
    return;
  }

  if (el.type === "text") {
    page.drawText(el.content, {
      x,
      y,
      size: el.fontSizePt,
      font: ctx.font,
    });
    return;
  }

  if (el.type === "grid") {
    drawGridLabels(page, el, mapFrame, ctx);
  }
}

function drawGridLabels(
  page: ReturnType<PDFDocument["addPage"]>,
  el: Extract<LayoutElement, { type: "grid" }>,
  mapFrame: MapFrameSpec,
  ctx: {
    font: Awaited<ReturnType<PDFDocument["embedFont"]>>;
    mapX: number;
    mapY: number;
    mapW: number;
    mapH: number;
  },
): void {
  const lines = 5;
  for (let i = 0; i <= lines; i += 1) {
    const t = i / lines;
    const lng = mapFrame.center[0] + (t - 0.5) * 0.02;
    const lat = mapFrame.center[1] + (t - 0.5) * 0.02;
    const label = formatGridLabel(lng, lat, el.labelFormat, el.intervalM);
    page.drawText(label, {
      x: ctx.mapX + t * ctx.mapW,
      y: ctx.mapY - 8,
      size: 6,
      font: ctx.font,
      color: rgb(0.2, 0.2, 0.2),
    });
    page.drawText(label, {
      x: ctx.mapX - 42,
      y: ctx.mapY + t * ctx.mapH,
      size: 6,
      font: ctx.font,
      color: rgb(0.2, 0.2, 0.2),
    });
  }
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] ?? "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
