import type { ExportWriterInput, ExportWriterResult } from "./types.js";

function ensureExtension(fileName: string, ext: string): string {
  return fileName.toLowerCase().endsWith(ext) ? fileName : `${fileName}${ext}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function writeKml(input: ExportWriterInput): ExportWriterResult {
  const placemarks = input.rows
    .map((row, i) => {
      const lon = Number(row.__lon);
      const lat = Number(row.__lat);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return "";
      const name = String(row.name ?? row.label ?? row.__feature_id ?? `p-${i}`);
      return `<Placemark><name>${escapeXml(name)}</name><Point><coordinates>${lon},${lat},0</coordinates></Point></Placemark>`;
    })
    .join("");
  const text = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>${placemarks}</Document></kml>`;
  return {
    fileName: ensureExtension(input.fileName, ".kml"),
    mimeType: "application/vnd.google-earth.kml+xml",
    data: new TextEncoder().encode(text),
  };
}

export function writeGpx(input: ExportWriterInput): ExportWriterResult {
  const points = input.rows
    .map((row, i) => {
      const lon = Number(row.__lon);
      const lat = Number(row.__lat);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return "";
      const name = String(row.name ?? row.label ?? row.__feature_id ?? `p-${i}`);
      return `<wpt lat="${lat}" lon="${lon}"><name>${escapeXml(name)}</name></wpt>`;
    })
    .join("");
  const text = `<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="GeoLibre Survey"><metadata><name>export</name></metadata>${points}</gpx>`;
  return {
    fileName: ensureExtension(input.fileName, ".gpx"),
    mimeType: "application/gpx+xml",
    data: new TextEncoder().encode(text),
  };
}
