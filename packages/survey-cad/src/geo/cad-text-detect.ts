import type { GeoFeature } from "@survey/core";
import type { CadEntityMetadata } from "../types.js";

/** True when the layer contains DXF TEXT/MTEXT entities with non-empty labels. */
export function hasCadTextLabels(features: GeoFeature[]): boolean {
  return features.some((f) => {
    if (f.geometry?.type !== "Point") return false;
    const label = f.properties?.label;
    if (typeof label !== "string" || label.trim().length === 0) return false;
    const cad = f.properties?._cad as CadEntityMetadata | undefined;
    return cad?.entityType === "TEXT" || cad?.entityType === "MTEXT";
  });
}
