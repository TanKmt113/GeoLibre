import type { ExportWriterInput, ExportWriterResult } from "./types.js";

function rowsToFeatureCollection(
  rows: Record<string, unknown>[],
): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = rows.map((row, i) => {
    const lon = Number(row.__lon);
    const lat = Number(row.__lat);
    const geometry =
      Number.isFinite(lon) && Number.isFinite(lat)
        ? ({ type: "Point", coordinates: [lon, lat] } as GeoJSON.Point)
        : null;
    const props = { ...row };
    delete props.__lon;
    delete props.__lat;
    delete props.__feature_id;
    return {
      type: "Feature",
      id: String(row.__feature_id ?? `row-${i}`),
      geometry,
      properties: props,
    };
  });
  return { type: "FeatureCollection", features };
}

function ensureExtension(fileName: string, ext: string): string {
  return fileName.toLowerCase().endsWith(ext) ? fileName : `${fileName}${ext}`;
}

export function writeGeoJson(input: ExportWriterInput): ExportWriterResult {
  const fc = rowsToFeatureCollection(input.rows);
  const text = JSON.stringify(fc, null, 2);
  return {
    fileName: ensureExtension(input.fileName, ".geojson"),
    mimeType: "application/geo+json",
    data: new TextEncoder().encode(text),
  };
}
