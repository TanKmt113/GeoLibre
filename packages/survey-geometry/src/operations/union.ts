import union from "@turf/union";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runUnion(input: GeometryInputMap["union"]): MeasurementResult {
  if (input.features.length === 0) {
    throw new Error("union requires at least one feature");
  }
  let merged = input.features[0]!;
  for (let i = 1; i < input.features.length; i++) {
    const next = union(merged, input.features[i]!);
    if (next) merged = next;
  }
  return {
    op: "union",
    value: input.features.length,
    units: "features",
    geometry: merged.geometry ?? undefined,
  };
}
