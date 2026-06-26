import nearestPoint from "@turf/nearest-point";
import { featureCollection, point } from "@turf/helpers";
import distance from "@turf/distance";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runNearestPoint(
  input: GeometryInputMap["nearestPoint"],
): MeasurementResult {
  const target = point(input.point);
  const nearest = nearestPoint(target, featureCollection(input.features));
  const dist = distance(target, nearest, { units: "kilometers" });
  return {
    op: "nearestPoint",
    value: dist,
    units: "kilometers",
    geometry: nearest.geometry ?? undefined,
  };
}
