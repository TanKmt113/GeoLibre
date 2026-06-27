import OverlayOp from "jsts/org/locationtech/jts/operation/overlay/OverlayOp.js";
import {
  explodeToFeatures,
  readFeatureGeometry,
} from "../jsts-adapter.js";
import type { TopologyInputMap, TopologyResult } from "../types.js";

export function runDifference(input: TopologyInputMap["difference"]): TopologyResult {
  const result = OverlayOp.difference(
    readFeatureGeometry(input.a),
    readFeatureGeometry(input.b),
  );
  const features = explodeToFeatures(result, { topologyOp: "difference" });
  return { op: "difference", features, featureCount: features.length };
}

export function runIntersection(input: TopologyInputMap["intersection"]): TopologyResult {
  const result = OverlayOp.intersection(
    readFeatureGeometry(input.a),
    readFeatureGeometry(input.b),
  );
  const features = explodeToFeatures(result, { topologyOp: "intersection" });
  return { op: "intersection", features, featureCount: features.length };
}
