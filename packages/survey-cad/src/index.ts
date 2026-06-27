export * from "./types.js";
export { CadImportEngine } from "./cad-import-engine.js";
export { createCadStack } from "./create-cad-stack.js";
export { writeDxf } from "./dxf/writer.js";
export { buildCadStyle, aciToHex, cadColorToHex, layerNameToColor, ensureMapVisibleColor } from "./styles/cad-style.js";
export { hasCadTextLabels } from "./geo/cad-text-detect.js";
export {
  applyAllCadLayerStatesToProject,
  applyCadLayerStateToProject,
  initCadLayerFromImport,
} from "./cad-layer-sync.js";
export type { DxfExportRequest, DxfWriteInput } from "./types.js";
export {
  parseDxfBuffer,
  parseDxfString,
  getDxfVersion,
  getDxfUnits,
} from "./dxf/parser.js";
export { mapDxfToFeatures } from "./dxf/entity-mapper.js";
export { extractImportedCadLayers } from "./dxf/style-extractor.js";
export {
  DwgAdapterError,
  type DwgAdapter,
  type DwgAdapterInfo,
  type DwgCapabilities,
  type DwgExportRequest,
  type DwgImportOptions,
  type DwgProbeResult,
} from "./dwg/adapter-contract.js";
export { DwgAdapterRegistry } from "./dwg/adapter-registry.js";
export { createDefaultDwgRegistry } from "./dwg/create-registry.js";
export { stubDwgAdapter } from "./dwg/stub-adapter.js";
export { libredwgDwgAdapter } from "./dwg/libredwg-adapter.js";
export { testDwgAdapter } from "./dwg/test-adapter.js";
export { convertDwgWithLibreDwg } from "./dwg/libredwg-pipeline.js";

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
