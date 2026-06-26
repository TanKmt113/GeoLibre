import type { GeoFeature } from "@survey/core";
import type { GeometryType } from "@survey/core";

export function detectGeometryType(
  features: GeoFeature[],
): GeometryType | "mixed" | "unknown" {
  const types = new Set<string>();
  for (const f of features) {
    if (!f.geometry) continue;
    types.add(f.geometry.type);
  }
  if (types.size === 0) return "unknown";
  if (types.size === 1) {
    const t = [...types][0]!;
    if (
      t === "Point" ||
      t === "LineString" ||
      t === "Polygon" ||
      t === "MultiPoint" ||
      t === "MultiLineString" ||
      t === "MultiPolygon" ||
      t === "GeometryCollection"
    ) {
      return t;
    }
  }
  return "mixed";
}
