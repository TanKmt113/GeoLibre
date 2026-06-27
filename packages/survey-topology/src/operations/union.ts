import OverlayOp from "jsts/org/locationtech/jts/operation/overlay/OverlayOp.js";
import {
  explodeToFeatures,
  readFeatureGeometry,
  writeFeature,
} from "../jsts-adapter.js";
import type { TopologyInputMap, TopologyResult } from "../types.js";

export function runUnion(input: TopologyInputMap["union"]): TopologyResult {
  if (!input.features.length) throw new Error("union requires at least one feature");
  let merged = readFeatureGeometry(input.features[0]!);
  for (let i = 1; i < input.features.length; i++) {
    merged = OverlayOp.union(merged, readFeatureGeometry(input.features[i]!));
  }
  const features = explodeToFeatures(merged, { topologyOp: "union" });
  return { op: "union", features, featureCount: features.length };
}

export function runMerge(input: TopologyInputMap["merge"]): TopologyResult {
  const unionResult = runUnion({ features: input.features });
  return { ...unionResult, op: "merge" };
}
