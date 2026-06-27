import type { TopologyInputMap, TopologyOp, TopologyResult } from "../types.js";
import { runBuffer } from "./buffer.js";
import { runDifference, runIntersection } from "./overlay.js";
import { runRepair } from "./repair.js";
import { runSplit } from "./split.js";
import { runMerge, runUnion } from "./union.js";
import { runValidate, validateFeatures } from "./validate.js";

export { validateFeatures };

export function runTopologyOp<T extends TopologyOp>(
  op: T,
  input: TopologyInputMap[T],
): TopologyResult {
  switch (op) {
    case "union":
      return runUnion(input as TopologyInputMap["union"]);
    case "difference":
      return runDifference(input as TopologyInputMap["difference"]);
    case "buffer":
      return runBuffer(input as TopologyInputMap["buffer"]);
    case "intersection":
      return runIntersection(input as TopologyInputMap["intersection"]);
    case "split":
      return runSplit(input as TopologyInputMap["split"]);
    case "merge":
      return runMerge(input as TopologyInputMap["merge"]);
    case "validate":
      return runValidate(input as TopologyInputMap["validate"]);
    case "repair":
      return runRepair(input as TopologyInputMap["repair"]);
    default:
      throw new Error(`Unsupported topology op: ${op as string}`);
  }
}

export function estimateTopologyWorkload(
  op: TopologyOp,
  input: TopologyInputMap[TopologyOp],
): { featureCount: number; vertexCount: number } {
  let featureCount = 0;
  let vertexCount = 0;

  const countFeature = (f: GeoJSON.Feature | undefined) => {
    if (!f?.geometry) return;
    featureCount += 1;
    vertexCount += countVertices(f.geometry);
  };

  const countFeatures = (features: GeoJSON.Feature[]) => {
    for (const f of features) countFeature(f);
  };

  switch (op) {
    case "union":
    case "merge":
    case "validate":
      countFeatures((input as TopologyInputMap["union"]).features);
      break;
    case "difference":
    case "intersection":
      countFeature((input as TopologyInputMap["difference"]).a);
      countFeature((input as TopologyInputMap["difference"]).b);
      break;
    case "buffer":
    case "repair":
      countFeature((input as TopologyInputMap["buffer"]).feature);
      break;
    case "split":
      countFeature((input as TopologyInputMap["split"]).polygon);
      vertexCount += countVertices({
        type: "LineString",
        coordinates: (input as TopologyInputMap["split"]).cutter.coordinates,
      });
      featureCount += 1;
      break;
  }

  return { featureCount, vertexCount };
}

function countVertices(geometry: GeoJSON.Geometry): number {
  switch (geometry.type) {
    case "Point":
      return 1;
    case "MultiPoint":
    case "LineString":
      return geometry.coordinates.length;
    case "MultiLineString":
    case "Polygon":
      return geometry.coordinates.flat(1).length;
    case "MultiPolygon":
      return geometry.coordinates.flat(2).length;
    case "GeometryCollection":
      return geometry.geometries.reduce((n, g) => n + countVertices(g), 0);
    default:
      return 0;
  }
}
