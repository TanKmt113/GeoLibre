import BufferOp from "jsts/org/locationtech/jts/operation/buffer/BufferOp.js";
import {
  explodeToFeatures,
  readFeatureGeometry,
} from "../jsts-adapter.js";
import type { TopologyInputMap, TopologyResult } from "../types.js";

const UNIT_SCALE: Record<string, number> = {
  meters: 1,
  kilometers: 1000,
  miles: 1609.344,
};

export function runBuffer(input: TopologyInputMap["buffer"]): TopologyResult {
  const scale = UNIT_SCALE[input.units ?? "meters"] ?? 1;
  const distance = input.distance * scale;
  const buffered = BufferOp.bufferOp(readFeatureGeometry(input.feature), distance);
  const features = explodeToFeatures(buffered, {
    topologyOp: "buffer",
    bufferDistance: input.distance,
    bufferUnits: input.units ?? "meters",
  });
  return { op: "buffer", features, featureCount: features.length };
}
