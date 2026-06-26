import centroid from "@turf/centroid";
import { feature } from "@turf/helpers";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runCentroid(
  input: GeometryInputMap["centroid"],
): MeasurementResult {
  const c = centroid(feature(input.geometry));
  const geom = c.geometry;
  const coords = geom?.type === "Point" ? geom.coordinates : [0, 0];
  return {
    op: "centroid",
    value: 1,
    units: "point",
    geometry: geom ?? undefined,
    label: `${coords[0]?.toFixed(6)}, ${coords[1]?.toFixed(6)}`,
  };
}
