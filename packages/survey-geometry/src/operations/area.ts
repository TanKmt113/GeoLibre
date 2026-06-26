import area from "@turf/area";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runArea(input: GeometryInputMap["area"]): MeasurementResult {
  const value = area({ type: "Feature", properties: {}, geometry: input.geometry });
  return {
    op: "area",
    value,
    units: "square-meters",
    geometry: input.geometry,
  };
}
