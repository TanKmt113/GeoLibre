import buffer from "@turf/buffer";
import { feature } from "@turf/helpers";
import type { GeometryInputMap, MeasurementResult } from "../types.js";

export function runBuffer(input: GeometryInputMap["buffer"]): MeasurementResult {
  const units = input.units ?? "kilometers";
  const buffered = buffer(feature(input.geometry), input.distance, { units });
  const geom = buffered.geometry ?? input.geometry;
  return {
    op: "buffer",
    value: input.distance,
    units,
    geometry: geom,
  };
}
