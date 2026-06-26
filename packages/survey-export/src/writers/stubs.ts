import type { ExportFormat } from "../types.js";

export class ExportNotImplementedError extends Error {
  constructor(format: string) {
    super(`Export format not implemented: ${format}`);
    this.name = "ExportNotImplementedError";
  }
}

export function writeStub(format: ExportFormat): never {
  throw new ExportNotImplementedError(format);
}
