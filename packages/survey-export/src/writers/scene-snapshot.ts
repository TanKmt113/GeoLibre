export interface ViewportExportOptions {
  quality?: number;
  fileName?: string;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Convert a canvas/data-URL snapshot into a downloadable image blob. */
export function viewportDataUrlToBlob(
  dataUrl: string,
  format: "png" | "jpeg",
  quality = 0.92,
): Blob {
  const mime = format === "jpeg" ? "image/jpeg" : "image/png";
  if (dataUrl.startsWith(`data:${mime}`)) {
    return new Blob([dataUrlToBytes(dataUrl)], { type: mime });
  }
  const bytes = dataUrlToBytes(dataUrl);
  return new Blob([bytes], { type: mime });
}

/** Capture an HTML canvas element to PNG/JPEG blob. */
export async function captureCanvasViewport(
  canvas: HTMLCanvasElement,
  format: "png" | "jpeg",
  quality = 0.92,
): Promise<Blob> {
  const mime = format === "jpeg" ? "image/jpeg" : "image/png";
  const dataUrl =
    format === "jpeg"
      ? canvas.toDataURL(mime, quality)
      : canvas.toDataURL(mime);
  return viewportDataUrlToBlob(dataUrl, format, quality);
}

export function viewportFileName(format: "png" | "jpeg", base = "viewport"): string {
  return `${base}.${format === "jpeg" ? "jpg" : "png"}`;
}
