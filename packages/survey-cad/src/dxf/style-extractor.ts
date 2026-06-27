import type { IDxf } from "dxf-parser";
import type { ImportedCadLayer } from "../types.js";

function pickLayerColor(layer: {
  color?: number;
  colorIndex?: number;
}): number | undefined {
  const index = layer.colorIndex;
  if (index != null && index >= 1 && index <= 255) return index;
  const color = layer.color;
  if (color == null || color === 0 || color === 256) return undefined;
  return color;
}

/** Extract CAD layer table styles from parsed DXF. */
export function extractImportedCadLayers(dxf: IDxf): ImportedCadLayer[] {
  const table = dxf.tables?.layer?.layers ?? {};
  return Object.values(table).map((layer) => ({
    name: layer.name,
    color: pickLayerColor(layer),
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
    color: pickLayerColor(layer),
    frozen: layer.frozen ?? false,
    locked: false,
  };
}
