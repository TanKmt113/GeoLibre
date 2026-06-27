import { writeDxf } from "@survey/cad/dxf-pipeline";
import type { ImportedCadLayer } from "@survey/cad";
import type { ExportWriterInput, ExportWriterResult } from "./types.js";

function ensureExtension(fileName: string, ext: string): string {
  return fileName.toLowerCase().endsWith(ext) ? fileName : `${fileName}${ext}`;
}

export interface DxfFeatureExportInput {
  fileName: string;
  features: GeoJSON.Feature[];
  layers?: ImportedCadLayer[];
  metricUnits?: boolean;
}

/** Production DXF writer — requires full feature geometries. */
export function writeDxfFromFeatures(
  input: DxfFeatureExportInput,
): ExportWriterResult {
  const buffer = writeDxf(
    { features: input.features, layers: input.layers ?? [] },
    { metricUnits: input.metricUnits !== false },
  );
  return {
    fileName: ensureExtension(input.fileName, ".dxf"),
    mimeType: "application/dxf",
    data: new Uint8Array(buffer),
  };
}

export function writeDxfRows(input: ExportWriterInput): ExportWriterResult {
  const features: GeoJSON.Feature[] = input.rows.map((row, i) => {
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
  return writeDxfFromFeatures({
    fileName: input.fileName,
    features,
    metricUnits: true,
  });
}
