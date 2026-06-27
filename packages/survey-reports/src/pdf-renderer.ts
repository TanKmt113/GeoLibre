import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { ReportData } from "./report-data.js";

export async function renderReportPdf(data: ReportData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([595, 842]);
  let y = 800;
  const margin = 40;
  const lineHeight = 14;

  page.drawText(data.title, { x: margin, y, size: 14, font: bold });
  y -= 24;

  if (data.summary) {
    for (const [key, value] of Object.entries(data.summary)) {
      page.drawText(`${key}: ${value}`, { x: margin, y, size: 9, font });
      y -= lineHeight;
    }
    y -= 8;
  }

  const header = data.columns.join(" | ");
  page.drawText(header.slice(0, 90), { x: margin, y, size: 8, font: bold });
  y -= lineHeight;

  for (const row of data.rows) {
    if (y < 60) {
      page = pdf.addPage([595, 842]);
      y = 800;
    }
    const line = data.columns.map((c) => String(row[c] ?? "")).join(" | ");
    page.drawText(line.slice(0, 100), { x: margin, y, size: 8, font, color: rgb(0.15, 0.15, 0.15) });
    y -= lineHeight;
  }

  return pdf.save();
}
