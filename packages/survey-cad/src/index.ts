export * from "./types.js";
export { CadImportEngine } from "./cad-import-engine.js";
export { createCadStack } from "./create-cad-stack.js";
export {
  parseDxfBuffer,
  parseDxfString,
  getDxfVersion,
  getDxfUnits,
} from "./dxf/parser.js";
export { mapDxfToFeatures } from "./dxf/entity-mapper.js";
export { extractImportedCadLayers } from "./dxf/style-extractor.js";

import { parseDxfBuffer, getDxfVersion, getDxfUnits } from "./dxf/parser.js";

/** Probe DXF metadata on main thread (small files). */
export function probeDxfFromBuffer(buffer: ArrayBuffer): {
  version: string;
  unit: string;
  layerCount: number;
  entityCount: number;
} {
  const dxf = parseDxfBuffer(buffer, "auto");
  return {
    version: getDxfVersion(dxf),
    unit: getDxfUnits(dxf),
    layerCount: Object.keys(dxf.tables?.layer?.layers ?? {}).length,
    entityCount: dxf.entities?.length ?? 0,
  };
}
