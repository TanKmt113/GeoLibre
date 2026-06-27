import type { ExportFormat } from "../types.js";
import { writeCsv } from "./csv.js";
import { writeDxfRows } from "./dxf.js";
import { writeExcel } from "./excel.js";
import { writeGeoJson } from "./geojson.js";
import { writeGpx, writeKml } from "./kml-gpx.js";
import { writeStub } from "./stubs.js";
import type { ExportWriterInput, ExportWriterResult } from "./types.js";

export type { ExportWriterInput, ExportWriterResult } from "./types.js";
export { ExportNotImplementedError } from "./stubs.js";
export { writeCsv } from "./csv.js";
export { writeGeoJson } from "./geojson.js";

export function runExport(input: ExportWriterInput): ExportWriterResult {
  switch (input.format) {
    case "geojson":
      return writeGeoJson(input);
    case "csv":
      return writeCsv(input);
    case "excel":
      return writeExcel(input);
    case "kml":
      return writeKml(input);
    case "gpx":
      return writeGpx(input);
    case "dxf":
      return writeDxfRows(input);
    case "shapefile":
    case "dwg":
      return writeStub(input.format);
    default:
      return writeStub(input.format as ExportFormat);
  }
}
