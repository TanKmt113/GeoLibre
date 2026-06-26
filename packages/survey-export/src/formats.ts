import type { ExportFormat } from "./types.js";

export interface ExportFormatDescriptor {
  id: ExportFormat;
  label: string;
  implemented: boolean;
  extensions: string[];
}

export const EXPORT_FORMATS: ExportFormatDescriptor[] = [
  { id: "geojson", label: "GeoJSON", implemented: true, extensions: [".geojson"] },
  { id: "csv", label: "CSV", implemented: true, extensions: [".csv"] },
  { id: "excel", label: "Excel", implemented: true, extensions: [".xlsx"] },
  { id: "kml", label: "KML", implemented: true, extensions: [".kml"] },
  { id: "gpx", label: "GPX", implemented: true, extensions: [".gpx"] },
  { id: "shapefile", label: "Shapefile", implemented: false, extensions: [".zip"] },
  { id: "dxf", label: "DXF", implemented: false, extensions: [".dxf"] },
  { id: "dwg", label: "DWG", implemented: false, extensions: [".dwg"] },
];

export function getExportFormats(): ExportFormatDescriptor[] {
  return EXPORT_FORMATS;
}
