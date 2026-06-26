import distance from "@turf/distance";
import { point } from "@turf/helpers";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runDistance(
  input: GeometryInputMap["distance"],
): MeasurementResult {
  const units = input.units ?? "kilometers";
  const value = distance(point(input.from), point(input.to), { units });
  return {
    op: "distance",
    value,
    units,
    geometry: {
      type: "LineString",
      coordinates: [input.from, input.to],
    },
  };
}
