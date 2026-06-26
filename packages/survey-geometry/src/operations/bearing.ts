import bearing from "@turf/bearing";
import { point } from "@turf/helpers";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runBearing(
  input: GeometryInputMap["bearing"],
): MeasurementResult {
  const value = bearing(point(input.from), point(input.to));
  return {
    op: "bearing",
    value,
    units: "degrees",
    geometry: {
      type: "LineString",
      coordinates: [input.from, input.to],
    },
  };
}
