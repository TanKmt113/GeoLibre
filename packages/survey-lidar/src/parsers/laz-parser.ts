import { parseLasBuffer, readFullLasSource } from "./las-parser.js";
import type { ParsedPointBatch } from "./las-parser.js";

/** LAZ uses the same laz-perf path as LAS via @loaders.gl/las. */
export async function parseLazBuffer(buffer: ArrayBuffer): Promise<ParsedPointBatch> {
  return parseLasBuffer(buffer, "laz");
}

export async function parseLazSource(source: string | File): Promise<ParsedPointBatch> {
  const buffer = await readFullLasSource(source);
  return parseLazBuffer(buffer);
}
