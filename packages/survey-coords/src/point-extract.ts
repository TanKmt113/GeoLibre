import type { GeoFeature } from "@survey/core";

export interface PointCoord {
  id?: string;
  x: number;
  y: number;
}

/** Extract WGS/projected XY from GeoJSON features. */
export function extractPointsFromFeatures(features: GeoFeature[]): PointCoord[] {
  const points: PointCoord[] = [];
  for (const f of features) {
    const g = f.geometry;
    if (!g) continue;
    if (g.type === "Point") {
      const [x, y] = g.coordinates;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        points.push({ id: f.id, x, y });
      }
    } else if (g.type === "MultiPoint" && g.coordinates[0]) {
      const [x, y] = g.coordinates[0];
      if (Number.isFinite(x) && Number.isFinite(y)) {
        points.push({ id: f.id, x, y });
      }
    }
  }
  return points;
}

const LON_KEYS = ["__lon", "lon", "lng", "longitude", "x", "X"];
const LAT_KEYS = ["__lat", "lat", "latitude", "y", "Y"];

/** Fallback when geometry is not in FeatureStore but tabular coords exist (e.g. DuckDB). */
export function extractPointsFromRows(
  rows: Record<string, unknown>[],
): PointCoord[] {
  const points: PointCoord[] = [];
  for (const row of rows) {
    const lonKey = LON_KEYS.find((k) => row[k] != null && row[k] !== "");
    const latKey = LAT_KEYS.find((k) => row[k] != null && row[k] !== "");
    if (!lonKey || !latKey) continue;
    const x = Number(row[lonKey]);
    const y = Number(row[latKey]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    points.push({
      id: String(row.__feature_id ?? row.id ?? ""),
      x,
      y,
    });
  }
  return points;
}
