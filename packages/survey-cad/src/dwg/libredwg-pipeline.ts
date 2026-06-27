import type { LibreDwg } from "@mlightcad/libredwg-web";
import type { CadImportResult, DxfImportOptions } from "../types.js";
import {
  extractImportedCadLayers,
  getDxfUnits,
  getDxfVersion,
  mapDxfToFeatures,
  parseDxfBuffer,
} from "../dxf-pipeline.js";

/**
 * Convert a DWG buffer using an initialized LibreDWG instance (DWG→DXF→features).
 */
export function convertDwgWithLibreDwg(
  libredwg: LibreDwg,
  buffer: ArrayBuffer,
  options: DxfImportOptions,
): CadImportResult {
  const dxfBytes = libredwg.dwg_write_dxf(buffer);
  if (!dxfBytes?.byteLength) {
    throw new Error("Failed to convert DWG to DXF (unsupported or corrupt file)");
  }

  const dxfBuffer =
    dxfBytes.byteOffset === 0 &&
    dxfBytes.byteLength === dxfBytes.buffer.byteLength
      ? dxfBytes.buffer
      : dxfBytes.buffer.slice(
          dxfBytes.byteOffset,
          dxfBytes.byteOffset + dxfBytes.byteLength,
        );

  const encoding = options.encoding ?? "auto";
  const dxf = parseDxfBuffer(dxfBuffer, encoding);
  const layers = extractImportedCadLayers(dxf);
  const { features, warnings } = mapDxfToFeatures(dxf, {
    expandBlocks: options.expandBlocks !== false,
  });

  return {
    layers,
    features,
    warnings,
    metadata: {
      version: getDxfVersion(dxf),
      entityCount: features.length,
      unit: getDxfUnits(dxf),
    },
  };
}
