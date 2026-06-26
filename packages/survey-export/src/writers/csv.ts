import Papa from "papaparse";
import type { ExportWriterInput, ExportWriterResult } from "./types.js";

function ensureExtension(fileName: string, ext: string): string {
  return fileName.toLowerCase().endsWith(ext) ? fileName : `${fileName}${ext}`;
}

export function writeCsv(input: ExportWriterInput): ExportWriterResult {
  const rows = input.rows.map((row) => {
    const copy = { ...row };
    if (!input.includeGeometry) {
      delete copy.__lon;
      delete copy.__lat;
    }
    return copy;
  });
  const text = Papa.unparse(rows);
  return {
    fileName: ensureExtension(input.fileName, ".csv"),
    mimeType: "text/csv",
    data: new TextEncoder().encode(text),
  };
}
