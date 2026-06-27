import BufferOp from "jsts/org/locationtech/jts/operation/buffer/BufferOp.js";
import OverlayOp from "jsts/org/locationtech/jts/operation/overlay/OverlayOp.js";
import {
  explodeToFeatures,
  readFeatureGeometry,
  readGeometry,
} from "../jsts-adapter.js";
import type { TopologyInputMap, TopologyResult } from "../types.js";

export function runSplit(input: TopologyInputMap["split"]): TopologyResult {
  const polygon = readFeatureGeometry(input.polygon);
  const cutter = readGeometry(input.cutter);
  const slit = BufferOp.bufferOp(cutter, 1e-9);
  const diff = OverlayOp.difference(polygon, slit);
  const features = explodeToFeatures(diff, {
    topologyOp: "split",
    sourceId: input.polygon.id ?? input.polygon.properties?.id,
  });

  if (features.length < 2) {
    throw new Error("Split produced fewer than two polygons — adjust cut line");
  }

  return { op: "split", features, featureCount: features.length };
}
