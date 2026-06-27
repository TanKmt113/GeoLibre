import BufferOp from "jsts/org/locationtech/jts/operation/buffer/BufferOp.js";
import IsValidOp from "jsts/org/locationtech/jts/operation/valid/IsValidOp.js";
import {
  explodeToFeatures,
  readFeatureGeometry,
} from "../jsts-adapter.js";
import type { TopologyInputMap, TopologyResult } from "../types.js";

export function runRepair(input: TopologyInputMap["repair"]): TopologyResult {
  const strategy = input.strategy ?? "buffer-zero";
  const source = readFeatureGeometry(input.feature);
  let repaired = source;

  if (strategy === "buffer-zero") {
    repaired = BufferOp.bufferOp(source, 0);
  } else if (!IsValidOp.isValid(source)) {
    repaired = BufferOp.bufferOp(source, 0);
  }

  const features = explodeToFeatures(repaired, {
    topologyOp: "repair",
    repairStrategy: strategy,
    sourceId: input.feature.id ?? input.feature.properties?.id,
  });

  return { op: "repair", features, featureCount: features.length };
}
