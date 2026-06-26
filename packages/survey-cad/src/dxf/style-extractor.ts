import type { IDxf } from "dxf-parser";
import type { ImportedCadLayer } from "../types.js";

/** Extract CAD layer table styles from parsed DXF. */
export function extractImportedCadLayers(dxf: IDxf): ImportedCadLayer[] {
  const table = dxf.tables?.layer?.layers ?? {};
  return Object.values(table).map((layer) => ({
    name: layer.name,
    color: layer.color ?? layer.colorIndex,
    frozen: layer.frozen ?? false,
    locked: false,
  }));
}

export function layerStyleByName(
  dxf: IDxf,
  layerName: string,
): ImportedCadLayer {
  const layer = dxf.tables?.layer?.layers?.[layerName];
  if (!layer) {
    return { name: layerName, frozen: false, locked: false };
  }
  return {
    name: layer.name,
    color: layer.color ?? layer.colorIndex,
    frozen: layer.frozen ?? false,
    locked: false,
  };
}
