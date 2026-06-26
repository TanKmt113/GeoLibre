import type { ExportFormat } from "../types.js";

export interface ExportWriterInput {
  format: ExportFormat;
  fileName: string;
  rows: Record<string, unknown>[];
  includeGeometry: boolean;
}

export interface ExportWriterResult {
  fileName: string;
  mimeType: string;
  data: Uint8Array;
}
