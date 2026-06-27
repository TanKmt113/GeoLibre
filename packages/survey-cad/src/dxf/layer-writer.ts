import type { ImportedCadLayer } from "../types.js";
import { DxfTextBuilder } from "./dxf-text.js";

export function writeLayerTable(layers: ImportedCadLayer[]): DxfTextBuilder {
  const out = new DxfTextBuilder();
  out.table("LAYER", layers.length);
  for (const layer of layers) {
    out
      .pair(0, "LAYER")
      .pair(2, layer.name)
      .pair(70, layer.frozen ? 1 : 0)
      .pair(62, layer.color ?? 7)
      .pair(6, layer.linetype ?? "CONTINUOUS");
  }
  out.endTable();
  return out;
}

export function collectLayersFromFeatures(
  features: GeoJSON.Feature[],
): ImportedCadLayer[] {
  const map = new Map<string, ImportedCadLayer>();
  for (const f of features) {
    const name = String(f.properties?.cadLayer ?? "0");
    if (!map.has(name)) {
      map.set(name, { name, color: 5, frozen: false, locked: false });
    }
  }
  if (!map.size) {
    map.set("0", { name: "0", color: 7, frozen: false, locked: false });
  }
  return [...map.values()];
}
