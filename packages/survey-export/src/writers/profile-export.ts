import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export interface ProfileSampleRow {
  distanceM: number;
  elevationM: number;
  lng?: number;
  lat?: number;
}

export function exportProfileCsv(
  samples: ProfileSampleRow[],
  title: string,
): { blob: Blob; fileName: string } {
  const header = "distance_m,elevation_m,lng,lat";
  const lines = samples.map((s) =>
    [
      s.distanceM.toFixed(3),
      s.elevationM.toFixed(3),
      s.lng?.toFixed(6) ?? "",
      s.lat?.toFixed(6) ?? "",
    ].join(","),
  );
  const body = [header, ...lines].join("\n");
  const safe = title.replace(/[^\w.-]+/g, "_").slice(0, 48) || "profile";
  return {
    blob: new Blob([body], { type: "text/csv" }),
    fileName: `${safe}.csv`,
  };
}

export async function exportProfilePdf(
  samples: ProfileSampleRow[],
  title: string,
): Promise<{ blob: Blob; fileName: string }> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 420]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  page.drawText(title, { x: 40, y: 390, size: 14, font: bold, color: rgb(0.1, 0.1, 0.1) });

  if (samples.length === 0) {
    page.drawText("No profile samples", { x: 40, y: 360, size: 10, font });
  } else {
    const minD = samples[0]!.distanceM;
    const maxD = samples[samples.length - 1]!.distanceM;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const s of samples) {
      minZ = Math.min(minZ, s.elevationM);
      maxZ = Math.max(maxZ, s.elevationM);
    }
    const spanD = maxD - minD || 1;
    const spanZ = maxZ - minZ || 1;
    const left = 50;
    const bottom = 60;
    const width = 500;
    const height = 280;

    page.drawLine({
      start: { x: left, y: bottom },
      end: { x: left + width, y: bottom },
      thickness: 1,
      color: rgb(0.3, 0.3, 0.3),
    });
    page.drawLine({
      start: { x: left, y: bottom },
      end: { x: left, y: bottom + height },
      thickness: 1,
      color: rgb(0.3, 0.3, 0.3),
    });

    let prevX = left;
    let prevY = bottom + ((samples[0]!.elevationM - minZ) / spanZ) * height;
    for (let i = 1; i < samples.length; i++) {
      const s = samples[i]!;
      const x = left + ((s.distanceM - minD) / spanD) * width;
      const y = bottom + ((s.elevationM - minZ) / spanZ) * height;
      page.drawLine({
        start: { x: prevX, y: prevY },
        end: { x, y },
        thickness: 1.5,
        color: rgb(0.1, 0.45, 0.85),
      });
      prevX = x;
      prevY = y;
    }

    page.drawText(`0 m`, { x: left, y: bottom - 14, size: 8, font });
    page.drawText(`${maxD.toFixed(0)} m`, {
      x: left + width - 30,
      y: bottom - 14,
      size: 8,
      font,
    });
    page.drawText(`${minZ.toFixed(1)} m`, { x: 18, y: bottom, size: 8, font });
    page.drawText(`${maxZ.toFixed(1)} m`, {
      x: 18,
      y: bottom + height - 8,
      size: 8,
      font,
    });
  }

  const bytes = await pdf.save();
  const safe = title.replace(/[^\w.-]+/g, "_").slice(0, 48) || "profile";
  return {
    blob: new Blob([bytes], { type: "application/pdf" }),
    fileName: `${safe}.pdf`,
  };
}

export const exportCrossSectionCsv = exportProfileCsv;
export const exportCrossSectionPdf = exportProfilePdf;
