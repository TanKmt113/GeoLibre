import lineIntersect from "@turf/line-intersect";
import lineOffset from "@turf/line-offset";
import lineSlice from "@turf/line-slice";
import nearestPointOnLine from "@turf/nearest-point-on-line";
import distance from "@turf/distance";
import bearing from "@turf/bearing";
import destination from "@turf/destination";
import { lineString, point } from "@turf/helpers";

function asLineString(geometry: GeoJSON.LineString): ReturnType<typeof lineString> {
  return lineString(geometry.coordinates);
}

/** Trim a line at the nearest intersection with a cutter; keeps the segment containing pick. */
export function trimLine(
  target: GeoJSON.LineString,
  cutter: GeoJSON.LineString,
  pick: GeoJSON.Position,
): GeoJSON.LineString {
  const tLine = asLineString(target);
  const intersections = lineIntersect(tLine, asLineString(cutter));
  if (!intersections.features.length) {
    throw new Error("Trim: no intersection with cutter");
  }

  const pickPt = point(pick);
  const onLine = nearestPointOnLine(tLine, pickPt, { units: "meters" });
  let best: GeoJSON.LineString | null = null;
  let bestDist = Infinity;

  for (const isect of intersections.features) {
    if (!isect.geometry || isect.geometry.type !== "Point") continue;
    const startSlice = lineSlice(point(target.coordinates[0]!), isect, tLine);
    const endSlice = lineSlice(isect, point(target.coordinates[target.coordinates.length - 1]!), tLine);
    for (const candidate of [startSlice, endSlice]) {
      if (!candidate.geometry || candidate.geometry.type !== "LineString") continue;
      const near = nearestPointOnLine(candidate, pickPt, { units: "meters" });
      const d = distance(onLine, near, { units: "meters" });
      if (d < bestDist) {
        bestDist = d;
        best = candidate.geometry;
      }
    }
  }

  if (!best || best.coordinates.length < 2) {
    throw new Error("Trim: could not resolve segment at pick");
  }
  return best;
}

/** Extend a line endpoint until it meets the cutter line. */
export function extendLine(
  target: GeoJSON.LineString,
  cutter: GeoJSON.LineString,
  pick: GeoJSON.Position,
): GeoJSON.LineString {
  const coords = target.coordinates;
  const start = coords[0] as GeoJSON.Position;
  const end = coords[coords.length - 1] as GeoJSON.Position;
  const pickPt = point(pick);
  const distStart = distance(point(start), pickPt, { units: "meters" });
  const distEnd = distance(point(end), pickPt, { units: "meters" });
  const extendFromStart = distStart <= distEnd;

  const anchor = extendFromStart ? start : end;
  const neighbor = extendFromStart ? coords[1]! : coords[coords.length - 2]!;
  const brg = bearing(point(anchor), point(neighbor));
  const far = destination(point(anchor), 1_000, brg, { units: "kilometers" });
  const ray = lineString([anchor, far.geometry.coordinates]);
  const hit = lineIntersect(ray, asLineString(cutter));
  if (!hit.features.length || !hit.features[0]?.geometry) {
    throw new Error("Extend: no intersection with boundary");
  }

  const isect = hit.features[0].geometry as GeoJSON.Point;
  const nextCoords = extendFromStart
    ? [isect.coordinates, ...coords.slice(1)]
    : [...coords.slice(0, -1), isect.coordinates];
  return { type: "LineString", coordinates: nextCoords };
}

/** Offset a line by distance in meters (positive = right-hand side). */
export function offsetLine(
  line: GeoJSON.LineString,
  distanceM: number,
): GeoJSON.LineString {
  const out = lineOffset(asLineString(line), distanceM, { units: "meters" });
  if (!out.geometry || out.geometry.type !== "LineString") {
    throw new Error("Offset failed");
  }
  return out.geometry;
}

/** Fillet two lines with a circular arc radius (meters) — simplified corner round. */
export function filletLines(
  lineA: GeoJSON.LineString,
  lineB: GeoJSON.LineString,
  radiusM: number,
): GeoJSON.LineString {
  const ix = lineIntersect(asLineString(lineA), asLineString(lineB));
  if (!ix.features[0]?.geometry || ix.features[0].geometry.type !== "Point") {
    throw new Error("Fillet: lines do not intersect");
  }
  const corner = ix.features[0].geometry.coordinates;
  const nearA = nearestPointOnLine(asLineString(lineA), point(corner), { units: "meters" });
  const nearB = nearestPointOnLine(asLineString(lineB), point(corner), { units: "meters" });
  const mid = destination(
    point(corner),
    radiusM / 1000,
    (bearing(nearA, point(corner)) + bearing(nearB, point(corner))) / 2,
    { units: "kilometers" },
  ).geometry.coordinates;
  return {
    type: "LineString",
    coordinates: [nearA.geometry!.coordinates, mid, nearB.geometry!.coordinates],
  };
}

/** Chamfer two lines — returns shortened segments meeting at a bevel point. */
export function chamferLines(
  lineA: GeoJSON.LineString,
  lineB: GeoJSON.LineString,
  distanceM: number,
): GeoJSON.LineString {
  const ix = lineIntersect(asLineString(lineA), asLineString(lineB));
  if (!ix.features[0]?.geometry || ix.features[0].geometry.type !== "Point") {
    throw new Error("Chamfer: lines do not intersect");
  }
  const corner = ix.features[0].geometry.coordinates;
  const aEnd = nearestPointOnLine(asLineString(lineA), point(corner), { units: "meters" });
  const bEnd = nearestPointOnLine(asLineString(lineB), point(corner), { units: "meters" });
  const aBevel = destination(aEnd, distanceM / 1000, bearing(aEnd, point(corner)), {
    units: "kilometers",
  }).geometry.coordinates;
  const bBevel = destination(bEnd, distanceM / 1000, bearing(bEnd, point(corner)), {
    units: "kilometers",
  }).geometry.coordinates;
  return { type: "LineString", coordinates: [aBevel, corner, bBevel] };
}
