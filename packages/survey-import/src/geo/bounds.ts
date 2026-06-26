import type { GeoFeature, GeometryType } from "@survey/core";
import type { BBox } from "@survey/core";

function visitCoords(
  coords: number[] | number[][] | number[][][] | number[][][][],
  visit: (x: number, y: number) => void,
): void {
  if (typeof coords[0] === "number") {
    const [x, y] = coords as number[];
    if (Number.isFinite(x) && Number.isFinite(y)) visit(x, y);
    return;
  }
  for (const c of coords as number[][]) {
    visitCoords(c, visit);
  }
}

function walkGeometry(
  geometry: GeoJSON.Geometry | null,
  visit: (x: number, y: number) => void,
): void {
  if (!geometry) return;
  switch (geometry.type) {
    case "Point":
      visitCoords(geometry.coordinates, visit);
      break;
    case "MultiPoint":
    case "LineString":
      visitCoords(geometry.coordinates, visit);
      break;
    case "MultiLineString":
    case "Polygon":
      visitCoords(geometry.coordinates, visit);
      break;
    case "MultiPolygon":
      for (const poly of geometry.coordinates) visitCoords(poly, visit);
      break;
    case "GeometryCollection":
      for (const g of geometry.geometries) walkGeometry(g, visit);
      break;
  }
}

export function calculateBounds(features: GeoFeature[]): BBox | undefined {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  for (const f of features) {
    walkGeometry(f.geometry, (x, y) => {
      west = Math.min(west, x);
      south = Math.min(south, y);
      east = Math.max(east, x);
      north = Math.max(north, y);
    });
  }

  if (!Number.isFinite(west)) return undefined;
  return [west, south, east, north];
}

export function countFeatures(features: GeoFeature[]): number {
  return features.length;
}

export function detectGeometryType(
  features: GeoFeature[],
): GeometryType | "mixed" | "unknown" {
  const types = new Set<string>();
  for (const f of features) {
    if (!f.geometry) continue;
    types.add(f.geometry.type);
  }
  if (types.size === 0) return "unknown";
  if (types.size === 1) {
    const t = [...types][0]!;
    if (
      t === "Point" ||
      t === "LineString" ||
      t === "Polygon" ||
      t === "MultiPoint" ||
      t === "MultiLineString" ||
      t === "MultiPolygon" ||
      t === "GeometryCollection"
    ) {
      return t;
    }
  }
  return "mixed";
}
