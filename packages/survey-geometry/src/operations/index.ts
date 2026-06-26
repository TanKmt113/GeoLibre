import type { GeometryInputMap, GeometryOp, MeasurementResult } from "../types.js";
import { runArea } from "./area.js";
import { runBearing } from "./bearing.js";
import { runBuffer } from "./buffer.js";
import { runCentroid } from "./centroid.js";
import { runDistance } from "./distance.js";
import { runNearestPoint } from "./nearest.js";
import { runUnion } from "./union.js";
import envelope from "@turf/envelope";
import convex from "@turf/convex";
import intersect from "@turf/intersect";
import difference from "@turf/difference";
import { feature, featureCollection } from "@turf/helpers";

export function runGeometryOperation<T extends GeometryOp>(
  op: T,
  input: GeometryInputMap[T],
): MeasurementResult {
  switch (op) {
    case "distance":
      return runDistance(input as GeometryInputMap["distance"]);
    case "area":
      return runArea(input as GeometryInputMap["area"]);
    case "bearing":
      return runBearing(input as GeometryInputMap["bearing"]);
    case "buffer":
      return runBuffer(input as GeometryInputMap["buffer"]);
    case "union":
      return runUnion(input as GeometryInputMap["union"]);
    case "centroid":
      return runCentroid(input as GeometryInputMap["centroid"]);
    case "nearestPoint":
      return runNearestPoint(input as GeometryInputMap["nearestPoint"]);
    case "envelope": {
      const env = envelope(feature((input as GeometryInputMap["envelope"]).geometry));
      return {
        op: "envelope",
        value: 1,
        units: "bbox",
        geometry: env.geometry ?? undefined,
      };
    }
    case "convexHull": {
      const hullInput = input as GeometryInputMap["convexHull"];
      const hull = convex(featureCollection(hullInput.features));
      return {
        op: "convexHull",
        value: hullInput.features.length,
        units: "features",
        geometry: hull?.geometry ?? undefined,
      };
    }
    case "intersection": {
      const ix = input as GeometryInputMap["intersection"];
      const result = intersect(
        feature(ix.a),
        feature(ix.b),
      );
      return {
        op: "intersection",
        value: result ? 1 : 0,
        units: "features",
        geometry: result?.geometry ?? undefined,
      };
    }
    case "difference": {
      const diff = input as GeometryInputMap["difference"];
      const result = difference(diff.a, diff.b);
      return {
        op: "difference",
        value: result ? 1 : 0,
        units: "features",
        geometry: result?.geometry ?? undefined,
      };
    }
    default:
      throw new Error(`Unsupported geometry op: ${op as string}`);
  }
}

export function estimateWorkload(
  op: GeometryOp,
  input: GeometryInputMap[GeometryOp],
): { featureCount: number; vertexCount: number } {
  let featureCount = 0;
  let vertexCount = 0;

  const countGeom = (g: GeoJSON.Geometry | null | undefined) => {
    if (!g) return;
    vertexCount += countVertices(g);
    featureCount += 1;
  };

  switch (op) {
    case "union":
    case "convexHull":
      featureCount = (input as GeometryInputMap["union"]).features.length;
      for (const f of (input as GeometryInputMap["union"]).features) {
        if (f.geometry) vertexCount += countVertices(f.geometry);
      }
      break;
    case "nearestPoint":
      featureCount = (input as GeometryInputMap["nearestPoint"]).features.length;
      for (const f of (input as GeometryInputMap["nearestPoint"]).features) {
        if (f.geometry) vertexCount += countVertices(f.geometry);
      }
      break;
    case "difference":
      countGeom((input as GeometryInputMap["difference"]).a.geometry);
      countGeom((input as GeometryInputMap["difference"]).b.geometry);
      break;
    case "intersection":
      countGeom((input as GeometryInputMap["intersection"]).a);
      countGeom((input as GeometryInputMap["intersection"]).b);
      break;
    case "distance":
    case "bearing":
      featureCount = 2;
      vertexCount = 2;
      break;
    default:
      if ("geometry" in input && input.geometry) {
        countGeom(input.geometry as GeoJSON.Geometry);
      }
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
