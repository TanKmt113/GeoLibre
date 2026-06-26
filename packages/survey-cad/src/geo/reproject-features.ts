import type { GeoFeature } from "@survey/core";
import type { Proj4Transformer } from "@survey/coords";

/** True when coordinates look like projected grid (not WGS84 lon/lat). */
export function isProjectedGridCoords(
  coords: [number, number][],
): boolean {
  if (!coords.length) return false;
  const grid = coords.filter(([x, y]) => Math.abs(x) > 180 || Math.abs(y) > 90);
  return grid.length > 0;
}

export function sampleCoordsFromFeatures(
  features: GeoFeature[],
  limit = 32,
): [number, number][] {
  const out: [number, number][] = [];
  for (const f of features) {
    if (out.length >= limit) break;
    walkPositions(f.geometry, (x, y) => {
      if (out.length < limit) out.push([x, y]);
    });
  }
  return out;
}

export function reprojectFeatures(
  features: GeoFeature[],
  transformer: Proj4Transformer,
  fromProjectionId: string,
  toProjectionId = "wgs84",
): GeoFeature[] {
  return features.map((f) => ({
    ...f,
    geometry: reprojectGeometry(
      f.geometry,
      transformer,
      fromProjectionId,
      toProjectionId,
    ),
  }));
}

function reprojectGeometry(
  geometry: GeoJSON.Geometry | null,
  transformer: Proj4Transformer,
  from: string,
  to: string,
): GeoJSON.Geometry | null {
  if (!geometry) return null;
  switch (geometry.type) {
    case "Point":
      return {
        type: "Point",
        coordinates: transformer.transform(
          [geometry.coordinates[0], geometry.coordinates[1]],
          from,
          to,
        ),
      };
    case "LineString":
      return {
        type: "LineString",
        coordinates: geometry.coordinates.map((c) =>
          transformer.transform([c[0], c[1]], from, to),
        ),
      };
    case "Polygon":
      return {
        type: "Polygon",
        coordinates: geometry.coordinates.map((ring) =>
          ring.map((c) => transformer.transform([c[0], c[1]], from, to)),
        ),
      };
    case "MultiPoint":
      return {
        type: "MultiPoint",
        coordinates: geometry.coordinates.map((c) =>
          transformer.transform([c[0], c[1]], from, to),
        ),
      };
    case "MultiLineString":
      return {
        type: "MultiLineString",
        coordinates: geometry.coordinates.map((line) =>
          line.map((c) => transformer.transform([c[0], c[1]], from, to)),
        ),
      };
    case "MultiPolygon":
      return {
        type: "MultiPolygon",
        coordinates: geometry.coordinates.map((poly) =>
          poly.map((ring) =>
            ring.map((c) => transformer.transform([c[0], c[1]], from, to)),
          ),
        ),
      };
    default:
      return geometry;
  }
}

function walkPositions(
  geometry: GeoJSON.Geometry | null,
  fn: (x: number, y: number) => void,
): void {
  if (!geometry) return;
  switch (geometry.type) {
    case "Point":
      fn(geometry.coordinates[0], geometry.coordinates[1]);
      break;
    case "LineString":
      for (const c of geometry.coordinates) fn(c[0], c[1]);
      break;
    case "Polygon":
      for (const ring of geometry.coordinates) {
        for (const c of ring) fn(c[0], c[1]);
      }
      break;
    case "MultiPoint":
      for (const c of geometry.coordinates) fn(c[0], c[1]);
      break;
    case "MultiLineString":
      for (const line of geometry.coordinates) {
        for (const c of line) fn(c[0], c[1]);
      }
      break;
    case "MultiPolygon":
      for (const poly of geometry.coordinates) {
        for (const ring of poly) {
          for (const c of ring) fn(c[0], c[1]);
        }
      }
      break;
    default:
      break;
  }
}
