import * as XLSX from "xlsx";
import type { ExportWriterInput, ExportWriterResult } from "./types.js";

function ensureExtension(fileName: string, ext: string): string {
  return fileName.toLowerCase().endsWith(ext) ? fileName : `${fileName}${ext}`;
}

export function writeExcel(input: ExportWriterInput): ExportWriterResult {
  const rows = input.rows.map((row) => {
    const copy = { ...row };
    if (!input.includeGeometry) {
      delete copy.__lon;
      delete copy.__lat;
    }
    return copy;
  });
  const sheet = XLSX.utils.json_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "export");
  const buffer = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return {
    fileName: ensureExtension(input.fileName, ".xlsx"),
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    data: new Uint8Array(buffer),
  };
}
